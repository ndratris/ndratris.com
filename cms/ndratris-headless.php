<?php
/**
 * Plugin Name: ndratris headless
 * Description: Content model, auto-publish and lockdown for the headless WordPress behind ndratris.com.
 * Version: 1.0.0
 *
 * Install as a must-use plugin: copy to wp-content/mu-plugins/ndratris-headless.php
 * Needs: WPGraphQL, Advanced Custom Fields (free is enough), WPGraphQL for ACF, Contact Form 7.
 * In wp-config.php:
 *   define( 'NDRATRIS_SITE', 'https://ndratris.com' );
 *   define( 'NDRATRIS_GH_REPO', 'ndratris/ndratris.com' );
 *   define( 'NDRATRIS_GH_TOKEN', '...' ); // fine-grained token: this repo only, "Contents: read and write"
 */
defined( 'ABSPATH' ) || exit;

if ( ! defined( 'NDRATRIS_SITE' ) ) {
	define( 'NDRATRIS_SITE', 'https://ndratris.com' );
}

/* ------------------------------------------------------------------ *
 * 1. Projects: /work/{slug}/ on the site, one post per case study
 * ------------------------------------------------------------------ */
add_action( 'init', function () {
	register_post_type( 'project', array(
		'labels'              => array(
			'name'          => 'Projects',
			'singular_name' => 'Project',
			'add_new_item'  => 'Add new project',
			'edit_item'     => 'Edit project',
			'all_items'     => 'All projects',
		),
		'public'              => true,
		'publicly_queryable'  => false, // no theme pages: the Astro site renders it
		'exclude_from_search' => true,
		'show_ui'             => true,
		'show_in_rest'        => false, // classic edit screen: all content is in the fields below
		'show_in_graphql'     => true,
		'graphql_single_name' => 'project',
		'graphql_plural_name' => 'projects',
		'menu_icon'           => 'dashicons-portfolio',
		'menu_position'       => 5,
		'supports'            => array( 'title', 'page-attributes', 'revisions' ),
		'rewrite'             => false,
		'has_archive'         => false,
	) );
} );

// Show the order column so projects can be sorted (lower "Order" = earlier on the site)
add_filter( 'manage_project_posts_columns', function ( $c ) {
	return array_slice( $c, 0, 2, true ) + array( 'menu_order' => 'Order' ) + $c;
} );
add_action( 'manage_project_posts_custom_column', function ( $col, $id ) {
	if ( 'menu_order' === $col ) {
		echo (int) get_post_field( 'menu_order', $id );
	}
}, 10, 2 );

/* ------------------------------------------------------------------ *
 * 2. Fields (ACF, registered in code so they live in git)
 *    Lists are textareas with one item per line, so free ACF is enough.
 * ------------------------------------------------------------------ */
add_action( 'acf/include_fields', function () {
	if ( ! function_exists( 'acf_add_local_field_group' ) ) {
		return;
	}
	$t = function ( $name, $label, $type = 'text', $extra = array() ) {
		return array_merge( array( 'key' => 'field_nd_' . $name, 'name' => $name, 'label' => $label, 'type' => $type, 'show_in_graphql' => 1 ), $extra );
	};
	$help = function ( $s ) {
		return array( 'instructions' => $s, 'rows' => 5 );
	};

	acf_add_local_field_group( array(
		'key'                => 'group_nd_project',
		'title'              => 'Project',
		'show_in_graphql'    => 1,
		'graphql_field_name' => 'projectFields',
		'location'           => array( array( array( 'param' => 'post_type', 'operator' => '==', 'value' => 'project' ) ) ),
		'position'           => 'acf_after_title',
		'fields'             => array(
			$t( 'tab_card', 'Card', 'tab' ),
			$t( 'tag', 'Tag', 'text', array( 'instructions' => 'Small label, e.g. "Fintech · Hong Kong"', 'required' => 1 ) ),
			$t( 'card_text', 'Card text', 'textarea', array( 'instructions' => 'One or two sentences for the project card.', 'rows' => 3, 'required' => 1 ) ),
			$t( 'card_image', 'Card image', 'image', array( 'return_format' => 'array', 'instructions' => 'Landscape photo or screenshot, about 1600 px wide.' ) ),
			$t( 'style', 'Card style', 'select', array( 'choices' => array( 'light' => 'Light', 'dark' => 'Dark', 'accent' => 'Accent (red)' ), 'default_value' => 'light' ) ),
			$t( 'size', 'Card size', 'select', array( 'choices' => array( 'lg' => 'Large (half row)', 'sm' => 'Small (third of a row)', 'xl' => 'Full width' ), 'default_value' => 'sm' ) ),
			$t( 'tab_page', 'Case study', 'tab' ),
			$t( 'display_title', 'Page title (optional)', 'text', array( 'instructions' => 'Longer title for the case study page. Leave empty to use the project name.' ) ),
			$t( 'summary', 'Summary', 'textarea', array( 'instructions' => 'Intro under the title. Also used as the search and share description.', 'rows' => 3, 'required' => 1 ) ),
			$t( 'context', 'The context', 'textarea', array( 'rows' => 4 ) ),
			$t( 'facts', 'Facts', 'textarea', $help( "One per line: Label | Value\nClient | Quantifeed" ) ),
			$t( 'phases', 'What we delivered', 'textarea', $help( "## Phase title, then one item per line\n## Website build\n- A new design and site structure" ) + array( 'rows' => 10 ) ),
			$t( 'results', 'Result numbers', 'textarea', $help( "One per line: Number | label\n3 months | from kickoff to launch" ) ),
			$t( 'extra_results', 'Other results', 'textarea', $help( 'One result per line.' ) ),
			$t( 'focus', 'Focus areas', 'text', array( 'instructions' => 'Comma separated, e.g. WordPress, Elementor, Maintenance' ) ),
			$t( 'tab_links', 'Links & logo', 'tab' ),
			$t( 'website_url', 'Website', 'url' ),
			$t( 'case_study_url', 'Taksu Digital case study', 'url' ),
			$t( 'read_more_url', 'Related article', 'text', array( 'instructions' => 'A path on ndratris.com, e.g. /blog/hubspot-to-wordpress-migration-checklist/' ) ),
			$t( 'logo', 'Client logo', 'image', array( 'return_format' => 'array' ) ),
			$t( 'logo_alt', 'Logo alt text', 'text' ),
			$t( 'logo_height', 'Logo height (px)', 'number', array( 'default_value' => 34 ) ),
			$t( 'logo_white', 'White logo (needs a dark background)', 'true_false', array( 'ui' => 1 ) ),
			$t( 'ai_summary', 'Summary for AI assistants (llms.txt)', 'textarea', array( 'rows' => 3, 'instructions' => 'One factual sentence: client, industry, what was delivered, results. Optional.' ) ),
		),
	) );

	acf_add_local_field_group( array(
		'key'                => 'group_nd_home',
		'title'              => 'Home page',
		'show_in_graphql'    => 1,
		'graphql_field_name' => 'homeFields',
		'location'           => array( array( array( 'param' => 'page', 'operator' => '==', 'value' => (string) (int) get_option( 'ndratris_home_settings_id' ) ) ) ),
		'fields'             => array(
			$t( 'seo_title', 'Search title' ),
			$t( 'seo_description', 'Search description', 'textarea', array( 'rows' => 2 ) ),
			$t( 'hello', 'Greeting (handwritten)' ),
			$t( 'heading', 'Heading' ),
			$t( 'heading_hidden', 'Heading for search engines and screen readers (hidden)' ),
			$t( 'lead', 'Intro', 'textarea', array( 'rows' => 3 ) ),
			$t( 'photo_alt', 'Photo description' ),
			$t( 'stats', 'Stats', 'textarea', $help( "One per line: number | suffix | label | note\n10 | + | Years | in web development" ) ),
			$t( 'services', 'Services', 'textarea', $help( "One per line: title | text" ) ),
			$t( 'roles', 'Experience', 'textarea', $help( "One per line: dates | job title | company | text" ) ),
			$t( 'contact_form_id', 'Contact Form 7 form ID', 'number' ),
		),
	) );
} );

// The "Home settings" page holds the home page fields. Created once, never shown publicly.
add_action( 'admin_init', function () {
	$id = (int) get_option( 'ndratris_home_settings_id' );
	if ( $id && get_post( $id ) ) {
		return;
	}
	$page = get_page_by_path( 'home-settings' );
	$id   = $page ? $page->ID : wp_insert_post( array( 'post_type' => 'page', 'post_title' => 'Home settings', 'post_name' => 'home-settings', 'post_status' => 'publish' ) );
	if ( $id && ! is_wp_error( $id ) ) {
		update_option( 'ndratris_home_settings_id', $id );
	}
} );

/* ------------------------------------------------------------------ *
 * 3. Auto-publish: tell GitHub to rebuild the site after content changes.
 *    Changes within a minute are batched into one rebuild.
 * ------------------------------------------------------------------ */
function ndratris_queue_rebuild( $new, $old, $post ) {
	if ( wp_is_post_revision( $post ) || wp_is_post_autosave( $post ) ) {
		return;
	}
	$watched = in_array( $post->post_type, array( 'post', 'project' ), true )
		|| ( 'page' === $post->post_type && (int) $post->ID === (int) get_option( 'ndratris_home_settings_id' ) );
	if ( ! $watched || ( 'publish' !== $new && 'publish' !== $old ) ) {
		return;
	}
	if ( ! wp_next_scheduled( 'ndratris_rebuild' ) ) {
		wp_schedule_single_event( time() + 60, 'ndratris_rebuild' );
	}
}
add_action( 'transition_post_status', 'ndratris_queue_rebuild', 10, 3 );
add_action( 'acf/save_post', function ( $id ) {
	$p = get_post( $id );
	if ( $p && 'publish' === $p->post_status ) {
		ndratris_queue_rebuild( 'publish', 'publish', $p );
	}
}, 20 );

add_action( 'ndratris_rebuild', function () {
	if ( ! defined( 'NDRATRIS_GH_TOKEN' ) || ! defined( 'NDRATRIS_GH_REPO' ) || ! preg_match( '#^[\w.-]+/[\w.-]+$#', NDRATRIS_GH_REPO ) ) {
		return;
	}
	$res = wp_remote_post( 'https://api.github.com/repos/' . NDRATRIS_GH_REPO . '/dispatches', array(
		'timeout' => 15,
		'headers' => array(
			'Authorization'        => 'Bearer ' . NDRATRIS_GH_TOKEN,
			'Accept'               => 'application/vnd.github+json',
			'X-GitHub-Api-Version' => '2022-11-28',
			'User-Agent'           => 'ndratris-cms',
		),
		'body'    => wp_json_encode( array( 'event_type' => 'wordpress_publish' ) ),
	) );
	$code = is_wp_error( $res ) ? $res->get_error_message() : wp_remote_retrieve_response_code( $res );
	update_option( 'ndratris_last_rebuild', array( 'time' => time(), 'result' => $code ), false );
} );

// "Rebuild site now" button in the admin bar, and the last result
add_action( 'admin_bar_menu', function ( $bar ) {
	if ( ! current_user_can( 'publish_posts' ) ) {
		return;
	}
	$last = get_option( 'ndratris_last_rebuild' );
	$bar->add_node( array(
		'id'    => 'ndratris-rebuild',
		'title' => 'Rebuild site' . ( $last ? ' (last: ' . esc_html( (string) $last['result'] ) . ')' : '' ),
		'href'  => wp_nonce_url( admin_url( 'admin-post.php?action=ndratris_rebuild' ), 'ndratris_rebuild' ),
	) );
}, 100 );
add_action( 'admin_post_ndratris_rebuild', function () {
	if ( ! current_user_can( 'publish_posts' ) || ! check_admin_referer( 'ndratris_rebuild' ) ) {
		wp_die( 'Not allowed', 403 );
	}
	do_action( 'ndratris_rebuild' );
	wp_safe_redirect( wp_get_referer() ?: admin_url() );
	exit;
} );

/* ------------------------------------------------------------------ *
 * 4. Headless lockdown
 * ------------------------------------------------------------------ */
// Visitors who open the CMS address go to the real site; the CMS is never indexed
add_action( 'template_redirect', function () {
	if ( is_user_logged_in() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || function_exists( 'is_graphql_http_request' ) && is_graphql_http_request() ) {
		return;
	}
	wp_redirect( NDRATRIS_SITE . '/', 301 );
	exit;
} );
add_action( 'send_headers', function () {
	header( 'X-Robots-Tag: noindex, nofollow', true );
	header( 'X-Content-Type-Options: nosniff' );
	header( 'Referrer-Policy: strict-origin-when-cross-origin' );
	if ( ! is_admin() ) {
		header( 'X-Frame-Options: SAMEORIGIN' );
	}
} );
add_filter( 'wp_robots', function () {
	return array( 'noindex' => true, 'nofollow' => true );
} );
add_filter( 'pre_option_blog_public', '__return_zero' );

// No XML-RPC, no pingbacks
add_filter( 'xmlrpc_enabled', '__return_false' );
add_filter( 'pings_open', '__return_false' );
add_filter( 'wp_headers', function ( $h ) {
	unset( $h['X-Pingback'] );
	return $h;
} );
remove_action( 'wp_head', 'wp_generator' );

// REST API: logged-out visitors only get Contact Form 7 (the site's form). Everything else needs a login.
add_filter( 'rest_authentication_errors', function ( $result ) {
	if ( ! empty( $result ) || is_user_logged_in() ) {
		return $result;
	}
	$route = isset( $GLOBALS['wp']->query_vars['rest_route'] ) ? $GLOBALS['wp']->query_vars['rest_route'] : '';
	if ( '' === $route && isset( $_SERVER['REQUEST_URI'] ) ) {
		$route = (string) wp_parse_url( wp_unslash( $_SERVER['REQUEST_URI'] ), PHP_URL_PATH );
	}
	if ( false !== strpos( $route, '/contact-form-7/v1/contact-forms/' ) && false !== strpos( $route, '/feedback' ) ) {
		return $result;
	}
	return new WP_Error( 'rest_login_required', 'Login required.', array( 'status' => 401 ) );
} );

// Contact form: accept browser posts only from the live site (and local development)
add_filter( 'rest_pre_serve_request', function ( $served, $result, $request ) {
	if ( 0 !== strpos( $request->get_route(), '/contact-form-7/v1/' ) ) {
		return $served;
	}
	$origin  = get_http_origin();
	$allowed = array( NDRATRIS_SITE, 'http://localhost:4321', 'http://localhost:8095' );
	header_remove( 'Access-Control-Allow-Origin' );
	header_remove( 'Access-Control-Allow-Credentials' );
	if ( $origin && in_array( $origin, $allowed, true ) ) {
		header( 'Access-Control-Allow-Origin: ' . $origin );
		header( 'Vary: Origin', false );
	}
	return $served;
}, 20, 3 );

// GraphQL: hide user details from logged-out requests
add_filter( 'graphql_data_is_private', function ( $is_private, $model_name ) {
	return ( 'UserObject' === $model_name && ! is_user_logged_in() ) ? true : $is_private;
}, 10, 2 );
