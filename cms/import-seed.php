<?php
/**
 * One-time import of the current site content into WordPress, so nothing has to be retyped.
 * Run on the CMS server after activating the plugins (WP-CLI):
 *
 *   wp eval-file import-seed.php /path/to/app/src/data
 *
 * Safe to re-run: existing projects and posts (same slug) are updated, not duplicated.
 * Images are copied from this project's assets/ folder when it's there, otherwise from the live site.
 */
defined( 'ABSPATH' ) || exit( "Run with: wp eval-file import-seed.php <data dir>\n" );
require_once ABSPATH . 'wp-admin/includes/media.php';
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/image.php';

$dir = isset( $args[0] ) ? rtrim( $args[0], '/' ) : __DIR__ . '/../app/src/data';
$read = function ( $name ) use ( $dir ) {
	$data = json_decode( (string) file_get_contents( "$dir/$name.json" ), true );
	if ( ! is_array( $data ) ) {
		WP_CLI::error( "Cannot read $dir/$name.json" );
	}
	return $data;
};
$image = function ( $path, $post_id ) use ( $dir ) {
	if ( ! $path ) {
		return null;
	}
	$file = dirname( $dir, 3 ) . $path; // app/src/data -> the project folder
	if ( is_readable( $file ) ) {
		$tmp = wp_tempnam( basename( $file ) );
		copy( $file, $tmp );
		$id = media_handle_sideload( array( 'name' => basename( $file ), 'tmp_name' => $tmp ), $post_id );
	} else {
		$id = media_sideload_image( 'https://ndratris.com' . $path, $post_id, null, 'id' );
	}
	return is_wp_error( $id ) ? null : $id;
};
$upsert = function ( $type, $slug, $fields ) {
	$found = get_posts( array( 'post_type' => $type, 'name' => $slug, 'post_status' => 'any', 'numberposts' => 1 ) );
	$fields += array( 'post_type' => $type, 'post_name' => $slug, 'post_status' => 'publish' );
	if ( $found ) {
		$fields['ID'] = $found[0]->ID;
	}
	return wp_insert_post( wp_slash( $fields ), true );
};
// Indonesian for the boxes next to each English field (made by tools/i18n/seed_id.py). Only empty boxes are filled.
$seed_id = is_readable( "$dir/seed-id.json" ) ? json_decode( (string) file_get_contents( "$dir/seed-id.json" ), true ) : array();
$fill_id = function ( $values, $post_id, $prefix = 'field_nd_' ) {
	foreach ( (array) $values as $k => $v ) {
		if ( '' === trim( (string) get_field( $prefix . $k, $post_id, false ) ) ) {
			update_field( $prefix . $k, $v, $post_id );
		}
	}
};
$join = function ( $rows, $keys ) {
	return implode( "\n", array_map( function ( $r ) use ( $keys ) {
		return implode( ' | ', array_map( function ( $k ) use ( $r ) { return $r[ $k ]; }, $keys ) );
	}, $rows ) );
};

// Projects
foreach ( $read( 'projects' ) as $p ) {
	$id = $upsert( 'project', $p['slug'], array( 'post_title' => $p['name'], 'menu_order' => $p['order'] ) );
	if ( is_wp_error( $id ) ) {
		WP_CLI::warning( $p['slug'] . ': ' . $id->get_error_message() );
		continue;
	}
	$phases = implode( "\n", array_map( function ( $ph ) {
		return '## ' . $ph['title'] . "\n- " . implode( "\n- ", $ph['items'] );
	}, $p['phases'] ) );
	$f = array(
		'tag' => $p['tag'], 'card_text' => $p['card'], 'style' => $p['style'], 'size' => $p['size'],
		'display_title' => (string) $p['title'], 'summary' => $p['summary'], 'context' => $p['context'],
		'facts' => $join( $p['facts'], array( 'label', 'value' ) ), 'phases' => $phases,
		'results' => $join( $p['results'], array( 'value', 'label' ) ), 'extra_results' => implode( "\n", $p['extra_results'] ),
		'focus' => implode( ', ', $p['focus'] ), 'website_url' => (string) $p['site'], 'case_study_url' => (string) $p['source'],
		'read_more_url' => (string) $p['read'], 'ai_summary' => (string) $p['llms'],
		'project_seo_title' => (string) $p['seo']['title'], 'project_seo_description' => (string) $p['seo']['description'],
		'in_menu' => ! empty( $p['menu'] ), 'source_label' => (string) ( $p['sourceLabel'] ?? '' ),
		'read_label' => (string) ( $p['readLabel'] ?? '' ), 'results_note' => (string) ( $p['resultsNote'] ?? '' ),
	);
	if ( $p['logo'] ) {
		$f += array( 'logo_alt' => $p['logo']['alt'], 'logo_height' => $p['logo']['height'], 'logo_white' => 'logo-white' === $p['logo']['class'] );
		if ( ! get_field( 'field_nd_logo', $id ) ) {
			$f['logo'] = $image( $p['logo']['src'], $id );
		}
	}
	if ( ! get_field( 'field_nd_card_image', $id ) ) {
		$f['card_image'] = $image( $p['image'], $id );
	}
	foreach ( $p['shots'] as $i => $s ) {
		$k = 'shot_' . ( $i + 1 );
		$f[ $k . '_caption' ] = $s['caption'];
		if ( ! get_field( 'field_nd_' . $k, $id ) && ( $img = $image( $s['src'], $id ) ) ) {
			update_post_meta( $img, '_wp_attachment_image_alt', wp_slash( $s['alt'] ) );
			$f[ $k ] = $img;
		}
	}
	foreach ( $f as $k => $v ) {
		update_field( 'field_nd_' . $k, $v, $id ); // field keys work before any value exists
	}
	$fill_id( $seed_id['projects'][ $p['slug'] ] ?? array(), $id );
	WP_CLI::log( "Project: {$p['slug']}" );
}

// Blog posts
foreach ( $read( 'posts' ) as $i => $p ) {
	$cat = term_exists( $p['tag'], 'category' ) ?: wp_insert_term( $p['tag'], 'category' );
	$id  = $upsert( 'post', $p['slug'], array(
		'post_title' => wp_specialchars_decode( $p['title'] ), 'post_excerpt' => wp_strip_all_tags( $p['excerpt'] ),
		'post_content' => $p['content'], 'post_date' => $p['date'] . sprintf( ' 08:%02d:00', max( 0, 59 - $i ) ),
		'post_category' => is_array( $cat ) ? array( (int) $cat['term_id'] ) : array(),
	) );
	if ( ! is_wp_error( $id ) ) {
		update_field( 'field_nd_post_indonesian_only', ! empty( $p['idOnly'] ), $id );
		$fill_id( $seed_id['posts'][ $p['slug'] ] ?? array(), $id, 'field_nd_post_' );
	}
	WP_CLI::log( is_wp_error( $id ) ? 'Post failed: ' . $p['slug'] : "Post: {$p['slug']}" );
}

// WordPress's sample post would otherwise appear on the blog
$sample = get_page_by_path( 'hello-world', OBJECT, 'post' );
if ( $sample && 'Hello world!' === $sample->post_title ) {
	wp_trash_post( $sample->ID );
}

// Home settings
ndratris_ensure_home_settings();
$home = $read( 'home' );
$hid  = (int) get_option( 'ndratris_home_settings_id' );
$h    = array(
	'seo_title' => $home['seo']['title'], 'seo_description' => $home['seo']['description'],
	'hello' => $home['hello'], 'heading' => $home['heading'], 'heading_hidden' => $home['headingHidden'],
	'lead' => $home['lead'], 'photo_alt' => $home['photoAlt'],
	'stats' => $join( $home['stats'], array( 'value', 'suffix', 'label', 'note' ) ),
	'services' => $join( $home['services'], array( 'title', 'text' ) ),
	'roles' => $join( $home['roles'], array( 'when', 'title', 'company', 'text' ) ),
);
$h += $home['text']; // every other page text has the same name in the file and in WordPress
foreach ( $h as $k => $v ) {
	update_field( 'field_nd_' . $k, $v, $hid );
}
$fill_id( $seed_id['home'] ?? array(), $hid );
foreach ( $home['aboutImages'] as $i => $path ) {
	if ( ! get_field( 'field_nd_about_image_' . ( $i + 1 ), $hid ) ) {
		update_field( 'field_nd_about_image_' . ( $i + 1 ), $image( $path, $hid ), $hid );
	}
}

// Client logos
foreach ( $home['logos'] as $i => $logo ) {
	$id = $upsert( 'client', sanitize_title( $logo['name'] ), array( 'post_title' => $logo['name'], 'menu_order' => $i + 1 ) );
	if ( is_wp_error( $id ) ) {
		continue;
	}
	update_field( 'field_nd_client_height', $logo['height'], $id );
	update_field( 'field_nd_client_white', 'logo-white' === $logo['class'], $id );
	if ( ! has_post_thumbnail( $id ) && ( $img = $image( $logo['src'], $id ) ) ) {
		set_post_thumbnail( $id, $img );
	}
	WP_CLI::log( "Client logo: {$logo['name']}" );
}
WP_CLI::success( 'Imported. Check Site content, Projects, Client logos and Posts.' );
