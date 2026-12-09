<?php
/**
 * One-time import of the current site content into WordPress, so nothing has to be retyped.
 * Run on the CMS server after activating the plugins (WP-CLI):
 *
 *   wp eval-file import-seed.php /path/to/app/src/data
 *
 * Safe to re-run: existing projects and posts (same slug) are updated, not duplicated.
 * Images are copied from the live site (https://ndratris.com/assets/...).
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
$image = function ( $path, $post_id ) {
	if ( ! $path ) {
		return null;
	}
	$id = media_sideload_image( 'https://ndratris.com' . $path, $post_id, null, 'id' );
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
	foreach ( $f as $k => $v ) {
		update_field( 'field_nd_' . $k, $v, $id ); // field keys work before any value exists
	}
	WP_CLI::log( "Project: {$p['slug']}" );
}

// Blog posts
foreach ( $read( 'posts' ) as $p ) {
	$cat = term_exists( $p['tag'], 'category' ) ?: wp_insert_term( $p['tag'], 'category' );
	$id  = $upsert( 'post', $p['slug'], array(
		'post_title' => wp_specialchars_decode( $p['title'] ), 'post_excerpt' => wp_strip_all_tags( $p['excerpt'] ),
		'post_content' => $p['content'], 'post_date' => $p['date'] . ' 08:00:00',
		'post_category' => is_array( $cat ) ? array( (int) $cat['term_id'] ) : array(),
	) );
	WP_CLI::log( is_wp_error( $id ) ? 'Post failed: ' . $p['slug'] : "Post: {$p['slug']}" );
}

// Home settings
do_action( 'admin_init' ); // creates the Home settings page if needed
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
foreach ( $h as $k => $v ) {
	update_field( 'field_nd_' . $k, $v, $hid );
}
WP_CLI::success( 'Imported. Check Projects, Posts and Pages → Home settings.' );
