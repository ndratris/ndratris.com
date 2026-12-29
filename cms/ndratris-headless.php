<?php
/**
 * Plugin Name: ndratris headless
 * Description: Content model, auto-publish and lockdown for the headless WordPress behind ndratris.com.
 * Version:     1.7.0
 *
 * Install as a must-use plugin: copy to wp-content/mu-plugins/ndratris-headless.php
 * Needs: WPGraphQL, Advanced Custom Fields (free is enough), WPGraphQL for ACF, Contact Form 7.
 * Optional: Yoast SEO. Its title, meta description, social image and "noindex" are used by the site (section 2b).
 * In wp-config.php:
 *   define( 'NDRATRIS_SITE', 'https://ndratris.com' );
 *   define( 'NDRATRIS_GH_REPO', 'ndratris/ndratris.com' );
 *   define( 'NDRATRIS_GH_TOKEN', '...' ); // fine-grained token: this repo only, "Actions: read and write"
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

	// Client logos in the moving strip under the banner: title = client name, featured image = logo
	register_post_type( 'client', array(
		'labels'              => array( 'name' => 'Client logos', 'singular_name' => 'Client logo', 'add_new_item' => 'Add client logo', 'edit_item' => 'Edit client logo' ),
		'public'              => true,
		'publicly_queryable'  => false,
		'exclude_from_search' => true,
		'show_in_rest'        => false,
		'show_in_graphql'     => true,
		'graphql_single_name' => 'client',
		'graphql_plural_name' => 'clients',
		'menu_icon'           => 'dashicons-images-alt2',
		'menu_position'       => 6,
		'supports'            => array( 'title', 'thumbnail', 'page-attributes' ),
		'rewrite'             => false,
		'has_archive'         => false,
	) );
} );
// Featured images: client logos, and share images for blog posts
add_action( 'after_setup_theme', function () {
	add_theme_support( 'post-thumbnails', array( 'post', 'client' ) );
}, 20 );
// "View post" and permalinks in the editor point at the real site
add_filter( 'post_link', function ( $url, $post ) {
	return ( 'publish' === $post->post_status && $post->post_name ) ? NDRATRIS_SITE . ( get_post_meta( $post->ID, 'indonesian_only', true ) ? '/id' : '' ) . '/blog/' . $post->post_name . '/' : $url;
}, 10, 2 );

// Show the order column so projects can be sorted (lower "Order" = earlier on the site)
foreach ( array( 'project', 'client' ) as $ndratris_type ) {
	add_filter( "manage_{$ndratris_type}_posts_columns", function ( $c ) {
		return array_slice( $c, 0, 2, true ) + array( 'menu_order' => 'Order' ) + $c;
	} );
	add_action( "manage_{$ndratris_type}_posts_custom_column", function ( $col, $id ) {
		if ( 'menu_order' === $col ) {
			echo (int) get_post_field( 'menu_order', $id );
		}
	}, 10, 2 );
}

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
	// Every text field gets an Indonesian twin beside it (name_id), used for the /id/ pages.
	// Empty Indonesian: the site uses the word list (tools/i18n/id.json), or shows the English.
	$bilingual = function ( $fields, $skip = array() ) {
		$out = array();
		foreach ( $fields as $f ) {
			if ( ! in_array( $f['type'], array( 'text', 'textarea' ), true ) || in_array( $f['name'], $skip, true ) ) {
				$out[] = $f;
				continue;
			}
			$f['wrapper'] = array( 'width' => 50 );
			$out[]        = $f;
			$out[]        = array_merge( $f, array(
				'key'          => $f['key'] . '_id',
				'name'         => $f['name'] . '_id',
				'label'        => 'Indonesian',
				'instructions' => 'Empty: uses the saved translation, or the English.',
				'required'     => 0,
			) );
		}
		return $out;
	};

	acf_add_local_field_group( array(
		'key'                => 'group_nd_project',
		'title'              => 'Project',
		'show_in_graphql'    => 1,
		'graphql_field_name' => 'projectFields',
		'location'           => array( array( array( 'param' => 'post_type', 'operator' => '==', 'value' => 'project' ) ) ),
		'position'           => 'acf_after_title',
		'fields'             => $bilingual( array(
			$t( 'tab_card', 'Card', 'tab' ),
			$t( 'tag', 'Tag', 'text', array( 'instructions' => 'Small label, e.g. "Fintech · Hong Kong"', 'required' => 1 ) ),
			$t( 'card_text', 'Card text', 'textarea', array( 'instructions' => 'One or two sentences for the project card.', 'rows' => 3, 'required' => 1 ) ),
			$t( 'card_image', 'Card image', 'image', array( 'return_format' => 'array', 'instructions' => 'Landscape photo or screenshot, about 1600 px wide.' ) ),
			$t( 'style', 'Card style', 'select', array( 'choices' => array( 'light' => 'Light', 'dark' => 'Dark', 'accent' => 'Accent (red)' ), 'default_value' => 'light' ) ),
			$t( 'size', 'Card size', 'select', array( 'choices' => array( 'lg' => 'Large (half row)', 'sm' => 'Small (third of a row)', 'xl' => 'Full width' ), 'default_value' => 'sm' ) ),
			$t( 'in_menu', 'Show in the Work menu', 'true_false', array( 'ui' => 1, 'instructions' => 'Listed under Work in the main menu, in project order.' ) ),
			$t( 'tab_page', 'Case study', 'tab' ),
			$t( 'display_title', 'Page title (optional)', 'text', array( 'instructions' => 'Longer title for the case study page. Leave empty to use the project name.' ) ),
			$t( 'summary', 'Summary', 'textarea', array( 'instructions' => 'Intro under the title. Also used as the search and share description.', 'rows' => 3, 'required' => 1 ) ),
			$t( 'context', 'The context', 'textarea', array( 'rows' => 4 ) ),
			$t( 'facts', 'Facts', 'textarea', $help( "One per line: Label | Value\nClient | Quantifeed" ) ),
			$t( 'phases', 'What we delivered', 'textarea', $help( "## Phase title, then one item per line\n## Website build\n- A new design and site structure" ) + array( 'rows' => 10 ) ),
			$t( 'results', 'Result numbers', 'textarea', $help( "One per line: Number | label\n3 months | from kickoff to launch" ) ),
			$t( 'extra_results', 'Other results', 'textarea', $help( 'One result per line.' ) ),
			$t( 'results_note', 'Note under the results', 'text', array( 'instructions' => 'Optional, e.g. where the numbers come from.' ) ),
			$t( 'focus', 'Focus areas', 'text', array( 'instructions' => 'Comma separated, e.g. WordPress, Elementor, Maintenance' ) ),
			$t( 'tab_shots', 'Screenshots', 'tab' ),
			$t( 'shot_1', 'Screenshot 1: after the context', 'image', array( 'return_format' => 'array', 'instructions' => 'Wide pictures get a browser frame, tall ones a phone frame. About 1440 px wide (phone: 780). Describe the picture in its Alt Text.' ) ),
			$t( 'shot_1_caption', 'Caption 1', 'text' ),
			$t( 'shot_2', 'Screenshot 2: after the first part of What we delivered', 'image', array( 'return_format' => 'array' ) ),
			$t( 'shot_2_caption', 'Caption 2', 'text' ),
			$t( 'shot_3', 'Screenshot 3: before How I ran it', 'image', array( 'return_format' => 'array' ) ),
			$t( 'shot_3_caption', 'Caption 3', 'text' ),
			$t( 'tab_links', 'Links & logo', 'tab' ),
			$t( 'website_url', 'Website', 'url' ),
			$t( 'case_study_url', 'Source case study', 'url', array( 'instructions' => 'The full case study elsewhere, e.g. on the agency\'s site.' ) ),
			$t( 'source_label', 'Source case study button', 'text', array( 'instructions' => 'e.g. Taksu Digital case study ↗. Empty: "Full case study ↗"' ) ),
			$t( 'read_more_url', 'Related article', 'text', array( 'instructions' => 'A path on ndratris.com, e.g. /blog/hubspot-to-wordpress-migration-checklist/' ) ),
			$t( 'read_label', 'Related article button', 'text', array( 'instructions' => 'Empty: "Related article"' ) ),
			$t( 'logo', 'Client logo', 'image', array( 'return_format' => 'array' ) ),
			$t( 'logo_alt', 'Logo alt text', 'text' ),
			$t( 'logo_height', 'Logo height (px)', 'number', array( 'default_value' => 34 ) ),
			$t( 'logo_white', 'White logo (needs a dark background)', 'true_false', array( 'ui' => 1 ) ),
			$t( 'ai_summary', 'Summary for AI assistants (llms.txt)', 'textarea', array( 'rows' => 3, 'instructions' => 'One factual sentence: client, industry, what was delivered, results. Optional.' ) ),
			$t( 'project_tab_seo', 'Search', 'tab' ),
			$t( 'seo_title', 'Search title', 'text', array( 'key' => 'field_nd_project_seo_title', 'instructions' => 'Shown in Google. About 60 characters. Leave empty to use the normal title.' ) ),
			$t( 'seo_description', 'Search description', 'textarea', array( 'key' => 'field_nd_project_seo_description', 'rows' => 2, 'instructions' => 'About 150 characters. Leave empty to use the summary.' ) ),
		), array( 'read_more_url', 'ai_summary' ) ),
	) );

	// Blog posts: the Indonesian version, and optional search title and description
	acf_add_local_field_group( array(
		'key'                => 'group_nd_post',
		'title'              => 'Indonesian & search',
		'show_in_graphql'    => 1,
		'graphql_field_name' => 'postFields',
		'location'           => array( array( array( 'param' => 'post_type', 'operator' => '==', 'value' => 'post' ) ) ),
		'fields'             => $bilingual( array(
			$t( 'post_tab_id', 'Indonesian', 'tab' ),
			$t( 'indonesian_only', 'Only on the Indonesian site', 'true_false', array( 'key' => 'field_nd_post_indonesian_only', 'ui' => 1, 'instructions' => 'Write the title, excerpt and article above in Indonesian. The post then shows only on /id/blog/, with no English page. The Indonesian boxes below stay empty.' ) ),
			$t( 'title_id', 'Title (Indonesian)', 'text', array( 'key' => 'field_nd_post_title_id' ) ),
			$t( 'excerpt_id', 'Excerpt (Indonesian)', 'textarea', array( 'key' => 'field_nd_post_excerpt_id', 'rows' => 3 ) ),
			$t( 'content_id', 'Article (Indonesian)', 'wysiwyg', array( 'key' => 'field_nd_post_content_id', 'media_upload' => 1, 'instructions' => 'The whole article in Indonesian, for /id/blog/. Empty: the article is translated from the saved word list, or shown in English.' ) ),
			$t( 'post_tab_seo', 'Search', 'tab' ),
			$t( 'seo_title', 'Search title', 'text', array( 'key' => 'field_nd_post_seo_title', 'instructions' => 'Shown in Google. About 60 characters. Leave empty to use the normal title.' ) ),
			$t( 'seo_description', 'Search description', 'textarea', array( 'key' => 'field_nd_post_seo_description', 'rows' => 2, 'instructions' => 'About 150 characters. Leave empty to use the summary.' ) ),
		), array( 'title_id', 'excerpt_id' ) ),
	) );

	// Client logos
	acf_add_local_field_group( array(
		'key'                => 'group_nd_client',
		'title'              => 'Logo',
		'show_in_graphql'    => 1,
		'graphql_field_name' => 'clientFields',
		'location'           => array( array( array( 'param' => 'post_type', 'operator' => '==', 'value' => 'client' ) ) ),
		'fields'             => array(
			$t( 'client_height', 'Height on the site (px)', 'number', array( 'default_value' => 34, 'min' => 12, 'max' => 48, 'instructions' => 'Set the logo itself as the featured image.' ) ),
			$t( 'client_white', 'White logo (needs a dark background)', 'true_false', array( 'ui' => 1 ) ),
		),
	) );

	// Site content: every other text on the site
	$html  = ' You can use <em>red italics</em> and <br> for a new line.';
	$line  = function ( $name, $label, $help = '' ) use ( $t ) {
		return $t( $name, $label, 'text', array( 'instructions' => $help ) );
	};
	$area  = function ( $name, $label, $help = '', $rows = 3 ) use ( $t ) {
		return $t( $name, $label, 'textarea', array( 'instructions' => $help, 'rows' => $rows ) );
	};
	$photo = function ( $n ) use ( $t ) {
		return $t( 'about_image_' . $n, 'Photo for card ' . $n . ' (not shown any more: the cards have drawings)', 'image', array( 'return_format' => 'array' ) );
	};
	acf_add_local_field_group( array(
		'key'                => 'group_nd_home',
		'title'              => 'Site content',
		'show_in_graphql'    => 1,
		'graphql_field_name' => 'homeFields',
		'location'           => array( array( array( 'param' => 'page', 'operator' => '==', 'value' => (string) (int) get_option( 'ndratris_home_settings_id' ) ) ) ),
		'position'           => 'acf_after_title',
		'fields'             => $bilingual( array(
			$t( 'tab_banner', 'Banner', 'tab' ),
			$line( 'hello', 'Greeting (handwritten)' ),
			$line( 'heading', 'Heading' ),
			$line( 'heading_hidden', 'Rest of the heading, for search engines and screen readers (hidden)' ),
			$area( 'lead', 'Intro' ),
			$t( 'hero_photo', 'Photo', 'image', array( 'return_format' => 'array', 'instructions' => 'Portrait, at least 1000 × 1500 px. It is cropped to that shape. Empty: the current photo.' ) ),
			$line( 'photo_alt', 'Photo description' ),
			$line( 'btn_see_work', 'First button' ),
			$line( 'btn_linkedin', 'Second button' ),
			$line( 'linkedin_url', 'Second button link (also the LinkedIn link elsewhere)' ),
			$t( 'tab_sections', 'Home sections', 'tab' ),
			$area( 'stats', 'Stats', "One per line: number | suffix | label | note\n10 | + | Years | in web development", 5 ),
			$line( 'services_heading', 'Services heading', $html ),
			$area( 'services_intro', 'Services intro', 'Shown under the heading. Leave an empty line between paragraphs.', 8 ),
			$area( 'services', 'Services', 'One per line: title | text', 5 ),
			$line( 'work_heading', 'Work heading', $html ),
			$area( 'work_intro', 'Work intro' ),
			$line( 'experience_heading', 'Experience heading', $html ),
			$area( 'experience_facts', 'Experience facts', 'One per line: label | text', 4 ),
			$area( 'roles', 'Experience', 'One per line: dates | job title | company | text', 6 ),
			$line( 'faq_heading', 'FAQ heading', $html ),
			$area( 'faq_intro', 'FAQ intro', 'Shown under the heading. Leave an empty line between paragraphs.', 3 ),
			$area( 'faq', 'FAQ', "One per line: question | answer. Also sent to Google and AI search as FAQ data.", 10 ),
			$line( 'reviews_heading', 'Reviews: heading', $html ),
			$area( 'reviews_intro', 'Reviews: text' ),
			$area( 'reviews', 'Reviews', 'One per line: what they wrote | name | where it was posted | stars (1 to 5) | photo link. The photo is optional: upload it under Media and paste its link; without one the first letter of the name shows. Reviews stay in their own language on /id/. The Google logo shows when the third part says Google. Copy real reviews word for word, and write […] where you leave a part out.', 6 ),
			$line( 'reviews_button', 'Reviews: button text' ),
			$line( 'reviews_link', 'Reviews: button link' ),
			$line( 'ebook_label', 'Ebook: small label' ),
			$line( 'ebook_heading', 'Ebook: heading (empty hides the ebook section)', $html ),
			$area( 'ebook_intro', 'Ebook: text' ),
			$line( 'ebook_meta', 'Ebook: small line under the text' ),
			$line( 'ebook_download', 'Ebook: button text' ),
			$line( 'ebook_link', 'Ebook: button link (the article)' ),
			$t( 'tab_about', 'About', 'tab' ),
			$line( 'about_heading', 'Heading', $html ),
			$area( 'about_cards', 'Place cards', 'Three lines: year | place | text', 4 ),
			$photo( 1 ),
			$photo( 2 ),
			$photo( 3 ),
			$photo( 4 ),
			$area( 'about_quote', 'Quote', $html ),
			$area( 'about_story', 'Story', 'Leave an empty line between paragraphs. You can use <strong>bold</strong>.', 12 ),
			$t( 'tab_contact', 'Contact', 'tab' ),
			$line( 'contact_hello', 'Greeting (handwritten)' ),
			$line( 'contact_heading', 'Contact box heading' ),
			$area( 'contact_text', 'Contact box text' ),
			$line( 'contact_page_heading', 'Contact page heading', $html ),
			$area( 'contact_page_lead', 'Contact page intro' ),
			$area( 'contact_page_facts', 'Contact page facts', 'One per line: label | text' ),
			$area( 'popup_text', 'Contact popup text' ),
			$t( 'contact_form_id', 'Contact Form 7 form ID', 'number' ),
			$line( 'btn_maps', 'Contact page: map button' ),
			$line( 'maps_url', 'Contact page: map link' ),
			$t( 'tab_form', 'Contact form', 'tab' ),
			$line( 'form_name', 'Name: label' ),
			$line( 'form_name_hint', 'Name: hint inside the box' ),
			$line( 'form_email', 'Email: label' ),
			$line( 'form_email_hint', 'Email: hint inside the box' ),
			$line( 'form_company', 'Company: label' ),
			$line( 'form_optional', 'The word after optional fields' ),
			$line( 'form_company_hint', 'Company: hint inside the box' ),
			$line( 'form_need', 'Choice: label' ),
			$area( 'form_options', 'Choice: options', 'One per line. They arrive in your email as "Needs: …".', 7 ),
			$line( 'form_details', 'Message: label' ),
			$line( 'form_details_hint', 'Message: hint inside the box' ),
			$line( 'form_send', 'Send button' ),
			$t( 'tab_menu', 'Menu & footer', 'tab' ),
			$area( 'nav_links', 'Main menu', "One per line: label | link. The last one is the red button.\nThe item linking to /#work gets the projects marked \"Show in the Work menu\".", 7 ),
			$line( 'footer_line', 'Footer: line before the live time and weather load' ),
			$area( 'footer_links', 'Footer links', 'One per line: label | link. A LinkedIn link shows as the LinkedIn logo.', 7 ),
			$line( 'footer_top', 'Footer: back to top link' ),
			$line( 'footer_copy', 'Footer: name after ©' ),
			$line( 'footer_email', 'Footer: email address (also used by the contact form when sending fails)' ),
			$t( 'tab_labels', 'Buttons & labels', 'tab' ),
			$line( 'label_services', 'Small label above the services' ),
			$line( 'label_work', 'Small label above the work (home and Work page)' ),
			$line( 'label_about', 'Small label above About' ),
			$line( 'label_experience', 'Small label above Experience' ),
			$line( 'label_faq', 'Small label above the FAQ' ),
			$line( 'label_blog', 'Small label on the Blog page' ),
			$line( 'label_contact', 'Small label on the Contact page' ),
			$line( 'btn_consult', 'Free consultation button' ),
			$line( 'btn_see_experience', 'About: link to the experience' ),
			$line( 'btn_all_cases', 'Home: link to all case studies' ),
			$line( 'btn_view_case', 'Project cards: link text' ),
			$line( 'btn_read_article', 'Blog cards: link text' ),
			$line( 'label_min_read', 'Blog: "min read"' ),
			$line( 'btn_start_conversation', 'Box under pages: button' ),
			$line( 'btn_visit_site', 'Case study: website button' ),
			$line( 'label_context', 'Case study: "The context"' ),
			$line( 'label_results', 'Case study: "Results"' ),
			$line( 'label_how', 'Case study: "How I ran it"' ),
			$line( 'label_focus', 'Case study: "Focus areas"' ),
			$t( 'tab_pages', 'Other pages', 'tab' ),
			$line( 'work_page_heading', 'Work page heading', $html ),
			$area( 'work_page_lead', 'Work page intro' ),
			$line( 'blog_page_heading', 'Blog page heading', $html ),
			$area( 'blog_page_lead', 'Blog page intro' ),
			$line( 'project_cta_heading', 'Box under case studies: heading' ),
			$area( 'project_cta_text', 'Box under case studies: text' ),
			$line( 'post_cta_heading', 'Box under blog posts: heading' ),
			$area( 'post_cta_text', 'Box under blog posts: text' ),
			$area( 'case_steps', 'How I ran it (every case study)', 'One per line: step | text', 6 ),
			$line( 'notfound_hello', 'Page not found: greeting (handwritten)' ),
			$line( 'notfound_heading', 'Page not found: heading', $html ),
			$area( 'notfound_text', 'Page not found: text' ),
			$t( 'tab_search', 'Search', 'tab' ),
			$line( 'seo_title', 'Home page search title', 'About 60 characters.' ),
			$area( 'seo_description', 'Home page search description', 'About 150 characters.', 2 ),
			$t( 'share_image', 'Default share image', 'image', array( 'return_format' => 'array', 'instructions' => 'Shown when a page without its own picture is shared. 1200 × 630 px; it is cropped to that size. Empty: the current image.' ) ),
			$line( 'work_page_seo_title', 'Work page search title' ),
			$area( 'work_page_seo_description', 'Work page search description', '', 2 ),
			$line( 'blog_page_seo_title', 'Blog page search title' ),
			$area( 'blog_page_seo_description', 'Blog page search description', '', 2 ),
			$line( 'contact_page_seo_title', 'Contact page search title' ),
			$area( 'contact_page_seo_description', 'Contact page search description', '', 2 ),
			$t( 'tab_id', 'Indonesian', 'tab' ),
			$area( 'translations', 'Other Indonesian translations', "Only for text that has no Indonesian box of its own. One per line: English => Indonesian\nWrite the English exactly as on the page. Anything missing shows in English on /id/.", 14 ),
		), array( 'linkedin_url', 'maps_url', 'footer_email', 'ebook_link', 'reviews_link', 'reviews', 'translations' ) ),
	) );
} );

// The "Home settings" page holds the home page fields. Created once, never shown publicly.
add_action( 'admin_init', 'ndratris_ensure_home_settings' );
function ndratris_ensure_home_settings() {
	$id = (int) get_option( 'ndratris_home_settings_id' );
	if ( $id && get_post( $id ) ) {
		return;
	}
	$page = get_page_by_path( 'home-settings' );
	$id   = $page ? $page->ID : wp_insert_post( array( 'post_type' => 'page', 'post_title' => 'Home settings', 'post_name' => 'home-settings', 'post_status' => 'publish' ) );
	if ( $id && ! is_wp_error( $id ) ) {
		update_option( 'ndratris_home_settings_id', $id );
	}
}
// A "Site content" link at the top of the admin menu, and a plain edit screen (the page has no body text)
add_action( 'admin_menu', function () {
	$id = (int) get_option( 'ndratris_home_settings_id' );
	if ( $id ) {
		add_menu_page( 'Site content', 'Site content', 'edit_pages', 'post.php?post=' . $id . '&action=edit', '', 'dashicons-edit-page', 4 );
	}
} );
add_filter( 'use_block_editor_for_post', function ( $use, $post ) {
	return (int) $post->ID === (int) get_option( 'ndratris_home_settings_id' ) ? false : $use;
}, 10, 2 );
add_action( 'add_meta_boxes_page', function ( $post ) {
	if ( (int) $post->ID === (int) get_option( 'ndratris_home_settings_id' ) ) {
		remove_post_type_support( 'page', 'editor' );
	}
} );

/* ------------------------------------------------------------------ *
 * 2b. Yoast SEO: what an editor types in the Yoast box reaches the site.
 *     Only values set on that post are sent (empty when left at Yoast's default), so the site's
 *     own wording is kept unless Yoast is filled in. Yoast's variables (%%title%%, %%sep%%...) are resolved.
 *     Canonical URLs, schema and the sitemap stay the site's own: Yoast's would point at this CMS address.
 * ------------------------------------------------------------------ */
add_action( 'graphql_register_types', function () {
	register_graphql_object_type( 'NdratrisYoast', array(
		'description' => 'Yoast SEO values set on this item (null when left empty)',
		'fields'      => array(
			'title'       => array( 'type' => 'String', 'description' => 'SEO title' ),
			'description' => array( 'type' => 'String', 'description' => 'Meta description' ),
			'image'       => array( 'type' => 'String', 'description' => 'Social (Facebook/LinkedIn) image URL, or the X image' ),
			'noindex'     => array( 'type' => 'Boolean', 'description' => '"Allow search engines to show this in search results?" set to No' ),
		),
	) );
	foreach ( array( 'Post', 'Project', 'Page' ) as $type ) {
		register_graphql_field( $type, 'yoast', array(
			'type'        => 'NdratrisYoast',
			'description' => 'Yoast SEO values for the site build',
			'resolve'     => function ( $model ) {
				if ( ! defined( 'WPSEO_VERSION' ) ) {
					return null;
				}
				$id   = (int) $model->databaseId;
				$post = get_post( $id );
				if ( ! $post || ! current_user_can( 'read_post', $id ) && 'publish' !== $post->post_status ) {
					return null;
				}
				$raw = function ( $key ) use ( $id, $post ) {
					$v = trim( (string) get_post_meta( $id, '_yoast_wpseo_' . $key, true ) );
					if ( '' !== $v && function_exists( 'wpseo_replace_vars' ) ) {
						$v = trim( wpseo_replace_vars( $v, $post ) );
					}
					return '' === $v ? null : wp_strip_all_tags( html_entity_decode( $v, ENT_QUOTES, 'UTF-8' ) );
				};
				$image = trim( (string) get_post_meta( $id, '_yoast_wpseo_opengraph-image', true ) );
				if ( '' === $image ) {
					$image = trim( (string) get_post_meta( $id, '_yoast_wpseo_twitter-image', true ) );
				}
				return array(
					'title'       => $raw( 'title' ),
					'description' => $raw( 'metadesc' ),
					'image'       => '' === $image ? null : esc_url_raw( $image ),
					'noindex'     => '1' === (string) get_post_meta( $id, '_yoast_wpseo_meta-robots-noindex', true ),
				);
			},
		) );
	}
} );

/* ------------------------------------------------------------------ *
 * 2c. Site content boxes that were never filled in open with the text the site shows
 *     (ndratris-defaults.json, uploaded next to this file by each deploy), so you edit
 *     the real text instead of an empty box. Saving stores it. Only on the edit screen:
 *     the site itself already falls back to the same text when a box is empty.
 * ------------------------------------------------------------------ */
add_filter( 'acf/load_value', function ( $value, $post_id, $field ) {
	if ( ( null !== $value && false !== $value && '' !== $value ) || ! is_admin() || wp_doing_ajax()
		|| ! in_array( $field['type'] ?? '', array( 'text', 'textarea' ), true )
		|| ! is_numeric( $post_id ) || 'home-settings' !== get_post_field( 'post_name', (int) $post_id ) ) {
		return $value;
	}
	static $defaults = null;
	if ( null === $defaults ) {
		$file     = __DIR__ . '/ndratris-defaults.json';
		$defaults = is_readable( $file ) ? (array) json_decode( (string) file_get_contents( $file ), true ) : array();
	}
	$name = $field['name'] ?? '';
	return isset( $defaults[ $name ] ) && is_string( $defaults[ $name ] ) ? $defaults[ $name ] : $value;
}, 10, 3 );

/* ------------------------------------------------------------------ *
 * 3. Auto-publish: tell GitHub to rebuild the site after content changes.
 *    Changes within half a minute are batched into one rebuild. The token can only start this workflow:
 *    it can't change code, even if WordPress were hacked.
 * ------------------------------------------------------------------ */
function ndratris_queue_rebuild( $new, $old, $post ) {
	if ( wp_is_post_revision( $post ) || wp_is_post_autosave( $post ) ) {
		return;
	}
	$watched = in_array( $post->post_type, array( 'post', 'project', 'client' ), true )
		|| ( 'page' === $post->post_type && (int) $post->ID === (int) get_option( 'ndratris_home_settings_id' ) );
	if ( ! $watched || ( 'publish' !== $new && 'publish' !== $old ) ) {
		return;
	}
	if ( ! wp_next_scheduled( 'ndratris_rebuild' ) ) {
		wp_schedule_single_event( time() + 30, 'ndratris_rebuild' );
	}
	// For the "Publishing…" status in the admin (section 3b)
	update_option( 'ndratris_publish', array( 'saved' => time() ), false );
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
	$res = wp_remote_post( 'https://api.github.com/repos/' . NDRATRIS_GH_REPO . '/actions/workflows/deploy.yml/dispatches', array(
		'timeout' => 15,
		'headers' => array(
			'Authorization'        => 'Bearer ' . NDRATRIS_GH_TOKEN,
			'Accept'               => 'application/vnd.github+json',
			'X-GitHub-Api-Version' => '2022-11-28',
			'User-Agent'           => 'ndratris-cms',
		),
		'body'    => wp_json_encode( array( 'ref' => 'main' ) ),
	) );
	$code = is_wp_error( $res ) ? $res->get_error_message() : wp_remote_retrieve_response_code( $res );
	update_option( 'ndratris_last_rebuild', array( 'time' => time(), 'result' => $code ), false );
	$state = (array) get_option( 'ndratris_publish', array() );
	update_option( 'ndratris_publish', array( 'saved' => $state['saved'] ?? time(), 'sent' => time(), 'result' => $code ), false );
} );

/* ------------------------------------------------------------------ *
 * 3b. Publishing status in the admin: a spinner as soon as you click Update, then
 *     "Sending → Building → Live" in the admin bar (and a notice on the edit screen),
 *     read from GitHub every few seconds while a publish is under way.
 * ------------------------------------------------------------------ */
function ndratris_publish_status() {
	$state = (array) get_option( 'ndratris_publish', array() );
	if ( ! defined( 'NDRATRIS_GH_TOKEN' ) || ! defined( 'NDRATRIS_GH_REPO' ) ) {
		return array( 'stage' => 'off' );
	}
	if ( empty( $state['saved'] ) ) {
		return array( 'stage' => 'idle' );
	}
	$next = wp_next_scheduled( 'ndratris_rebuild' );
	if ( $next ) {
		if ( $next < time() ) {
			spawn_cron(); // WordPress runs its timed jobs on page loads: give it a nudge
		}
		return array( 'stage' => 'queued', 'eta' => max( 0, $next - time() ) );
	}
	if ( empty( $state['sent'] ) ) {
		return array( 'stage' => time() - $state['saved'] > 600 ? 'idle' : 'queued', 'eta' => 0 );
	}
	if ( 204 !== (int) $state['result'] ) {
		return array( 'stage' => 'error', 'message' => 'GitHub refused the publish (' . $state['result'] . '). Check the token in wp-config.php.' );
	}
	// The newest run started by WordPress, asked of GitHub at most every 6 seconds
	$run = get_transient( 'ndratris_publish_run' );
	if ( false === $run || ( $run['created'] ?? 0 ) < $state['sent'] - 60 ) {
		$res = wp_remote_get( 'https://api.github.com/repos/' . NDRATRIS_GH_REPO . '/actions/workflows/deploy.yml/runs?event=workflow_dispatch&per_page=3', array(
			'timeout' => 8,
			'headers' => array(
				'Authorization'        => 'Bearer ' . NDRATRIS_GH_TOKEN,
				'Accept'               => 'application/vnd.github+json',
				'X-GitHub-Api-Version' => '2022-11-28',
				'User-Agent'           => 'ndratris-cms',
			),
		) );
		$run = array();
		foreach ( (array) ( json_decode( wp_remote_retrieve_body( $res ), true )['workflow_runs'] ?? array() ) as $r ) {
			$created = strtotime( $r['created_at'] ?? '' );
			if ( $created >= $state['sent'] - 60 ) {
				$run = array( 'created' => $created, 'status' => $r['status'], 'conclusion' => $r['conclusion'], 'url' => esc_url_raw( $r['html_url'] ), 'updated' => strtotime( $r['updated_at'] ) );
				break;
			}
		}
		set_transient( 'ndratris_publish_run', $run, 6 );
	}
	if ( ! $run ) {
		return array( 'stage' => time() - $state['sent'] > 600 ? 'idle' : 'starting' );
	}
	if ( 'completed' !== $run['status'] ) {
		return array( 'stage' => 'building', 'url' => $run['url'], 'since' => time() - $run['created'] );
	}
	if ( time() - $run['updated'] > 900 ) {
		return array( 'stage' => 'idle' );
	}
	return 'success' === $run['conclusion']
		? array( 'stage' => 'live', 'site' => NDRATRIS_SITE . '/' )
		: array( 'stage' => 'failed', 'url' => $run['url'] );
}
add_action( 'wp_ajax_ndratris_publish_status', function () {
	check_ajax_referer( 'ndratris_publish', 'nonce' );
	if ( ! current_user_can( 'edit_posts' ) ) {
		wp_send_json_error( null, 403 );
	}
	wp_send_json_success( ndratris_publish_status() );
} );
add_action( 'admin_bar_menu', function ( $bar ) {
	if ( is_admin() && current_user_can( 'edit_posts' ) ) {
		$bar->add_node( array( 'id' => 'nd-publish', 'title' => '<span class="nd-pub-dot"></span><span class="nd-pub-text">ndratris.com</span>', 'href' => NDRATRIS_SITE . '/', 'meta' => array( 'target' => '_blank' ) ) );
	}
}, 100 );
add_action( 'admin_notices', function () {
	$screen = get_current_screen();
	if ( $screen && 'post' === $screen->base && current_user_can( 'edit_posts' ) ) {
		echo '<div id="nd-publish-notice" class="notice nd-pub" hidden><div class="nd-pub-row"><span class="nd-pub-spin"></span><div><strong class="nd-pub-title"></strong><span class="nd-pub-sub"></span></div></div><div class="nd-pub-bar"><i></i></div></div>';
	}
} );
add_action( 'admin_footer', function () {
	if ( ! current_user_can( 'edit_posts' ) ) {
		return;
	}
	$cfg = array(
		'ajax'  => admin_url( 'admin-ajax.php' ),
		'nonce' => wp_create_nonce( 'ndratris_publish' ),
	);
	?>
<style>
#wp-admin-bar-nd-publish .ab-item{display:flex!important;align-items:center;gap:7px}
.nd-pub-dot{width:9px;height:9px;border-radius:50%;background:#8c8f94;display:inline-block;flex:none}
#wp-admin-bar-nd-publish.is-busy .nd-pub-dot{background:transparent;border:2px solid #72aee6;border-top-color:transparent;width:8px;height:8px;animation:nd-spin .8s linear infinite}
#wp-admin-bar-nd-publish.is-live .nd-pub-dot{background:#00a32a;box-shadow:0 0 0 0 rgba(0,163,42,.6);animation:nd-ping 1.4s ease-out 3}
#wp-admin-bar-nd-publish.is-failed .nd-pub-dot{background:#d63638}
.nd-pub{border-left-color:#72aee6;padding:12px 14px 0;overflow:hidden}
.nd-pub.is-live{border-left-color:#00a32a}.nd-pub.is-failed{border-left-color:#d63638}
.nd-pub-row{display:flex;gap:12px;align-items:center;padding-bottom:12px}
.nd-pub-row strong{display:block;font-size:14px;margin-bottom:2px}
.nd-pub-sub{color:#50575e}
.nd-pub-spin{width:20px;height:20px;flex:none;border-radius:50%;border:3px solid #c5d9ed;border-top-color:#2271b1;animation:nd-spin .8s linear infinite}
.nd-pub.is-live .nd-pub-spin{animation:none;border:none;background:#00a32a;position:relative}
.nd-pub.is-live .nd-pub-spin::after{content:"";position:absolute;left:7px;top:3px;width:5px;height:10px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}
.nd-pub.is-failed .nd-pub-spin{animation:none;border-color:#d63638}
.nd-pub-bar{height:3px;margin:0 -14px;background:#e5eff8}
.nd-pub-bar i{display:block;height:100%;width:0;background:#2271b1;transition:width .9s ease}
.nd-pub.is-live .nd-pub-bar i{background:#00a32a}.nd-pub.is-failed .nd-pub-bar i{background:#d63638}
.nd-pub-toast{position:fixed;right:24px;bottom:24px;z-index:100000;display:flex;gap:10px;align-items:center;background:#1d2327;color:#fff;padding:12px 16px;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.2);font-size:13px;animation:nd-up .25s ease-out}
.nd-pub-toast .nd-pub-spin{width:16px;height:16px;border-width:2px;border-color:rgba(255,255,255,.3);border-top-color:#fff}
@keyframes nd-spin{to{transform:rotate(360deg)}}
@keyframes nd-ping{to{box-shadow:0 0 0 8px rgba(0,163,42,0)}}
@keyframes nd-up{from{opacity:0;transform:translateY(8px)}}
@media (prefers-reduced-motion:reduce){.nd-pub-spin,#wp-admin-bar-nd-publish .nd-pub-dot{animation:none!important}.nd-pub-bar i{transition:none}}
</style>
<script>
(function () {
	var cfg = <?php echo wp_json_encode( $cfg ); ?>;
	var bar = document.getElementById('wp-admin-bar-nd-publish');
	var note = document.getElementById('nd-publish-notice');
	var timer = null, started = Date.now();
	var TEXT = {
		queued:   ['Publishing to ndratris.com…', 'Saved. Getting ready to publish, usually live in 1–2 minutes.', 15],
		starting: ['Publishing to ndratris.com…', 'Sent. The build is starting, usually live in 1–2 minutes.', 30],
		building: ['Publishing to ndratris.com…', 'Building and uploading the site. Almost there.', 60],
		live:     ['Live on ndratris.com ✓', 'Your update is on the site. A hard refresh may be needed to see it.', 100],
		failed:   ['Publishing failed', 'The live site was not changed. ', 100],
		error:    ['Publishing failed', '', 100],
		off:      ['Auto-publish is off', 'Add the GitHub token to wp-config.php to publish automatically.', 0]
	};
	function show(s) {
		var t = TEXT[s.stage];
		if (bar) {
			bar.className = bar.className.replace(/\bis-\w+/g, '').trim();
			var label = bar.querySelector('.nd-pub-text');
			if (t && s.stage !== 'off') {
				bar.classList.add(s.stage === 'live' ? 'is-live' : (s.stage === 'failed' || s.stage === 'error') ? 'is-failed' : 'is-busy');
				label.textContent = s.stage === 'live' ? 'Live ✓' : (s.stage === 'failed' || s.stage === 'error') ? 'Publish failed' : 'Publishing…';
			} else {
				label.textContent = 'ndratris.com';
			}
			if (s.url && (s.stage === 'failed' || s.stage === 'building')) bar.querySelector('a').href = s.url;
		}
		if (!note) return;
		if (!t || s.stage === 'idle' || s.stage === 'off') { note.hidden = true; return; }
		note.hidden = false;
		note.className = 'notice nd-pub' + (s.stage === 'live' ? ' is-live' : (s.stage === 'failed' || s.stage === 'error') ? ' is-failed' : '');
		note.querySelector('.nd-pub-title').textContent = t[0];
		var sub = note.querySelector('.nd-pub-sub');
		sub.textContent = s.stage === 'error' ? s.message : t[1];
		if (s.url && s.stage === 'failed') { var a = document.createElement('a'); a.href = s.url; a.target = '_blank'; a.textContent = 'See what went wrong'; sub.appendChild(a); }
		if (s.stage === 'live') { var b = document.createElement('a'); b.href = s.site; b.target = '_blank'; b.textContent = ' View the site →'; sub.appendChild(b); }
		// The bar creeps forward while waiting, so it never looks stuck
		var creep = Math.min(t[2] + (Date.now() - started) / 4000, s.stage === 'live' || s.stage === 'failed' ? 100 : 92);
		note.querySelector('.nd-pub-bar i').style.width = (s.stage === 'live' || s.stage === 'failed' || s.stage === 'error' ? 100 : creep) + '%';
	}
	function poll() {
		clearTimeout(timer);
		fetch(cfg.ajax + '?action=ndratris_publish_status&nonce=' + cfg.nonce, { credentials: 'same-origin' })
			.then(function (r) { return r.json(); })
			.then(function (j) {
				if (!j || !j.success) return;
				show(j.data);
				if (['queued', 'starting', 'building'].indexOf(j.data.stage) > -1) timer = setTimeout(poll, 4000);
			})
			.catch(function () { timer = setTimeout(poll, 8000); });
	}
	function toast() {
		if (document.querySelector('.nd-pub-toast')) return;
		var el = document.createElement('div');
		el.className = 'nd-pub-toast';
		el.innerHTML = '<span class="nd-pub-spin"></span><span>Saving… then publishing to ndratris.com, usually live in 1–2 minutes.</span>';
		document.body.appendChild(el);
		return el;
	}
	// Classic edit screens (Site content, projects, client logos): feedback the moment Update is clicked
	var form = document.getElementById('post');
	if (form) form.addEventListener('submit', function () { toast(); if (bar) { bar.classList.add('is-busy'); bar.querySelector('.nd-pub-text').textContent = 'Saving…'; } });
	// Block editor (blog posts): saves without reloading, so watch for the save to finish
	if (window.wp && wp.data && wp.data.select('core/editor')) {
		var was = false;
		wp.data.subscribe(function () {
			var ed = wp.data.select('core/editor'), saving = ed.isSavingPost() && !ed.isAutosavingPost();
			if (was && !saving && ed.didPostSaveRequestSucceed() && ed.getEditedPostAttribute('status') === 'publish') {
				started = Date.now();
				var el = toast();
				if (el) setTimeout(function () { el.remove(); }, 6000);
				setTimeout(poll, 1500);
			}
			was = saving;
		});
	}
	poll(); // once per admin page; it keeps going only while a publish is under way
})();
</script>
	<?php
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
// Visitors who open the CMS address go to the real site; the CMS is never indexed. Runs first (priority 0):
// WordPress's own redirect would otherwise turn /?author=1 into /author/<username>/ and give the login name away.
add_action( 'template_redirect', function () {
	if ( is_user_logged_in() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || function_exists( 'is_graphql_http_request' ) && is_graphql_http_request() ) {
		return;
	}
	wp_redirect( NDRATRIS_SITE . '/', 301 );
	exit;
}, 0 );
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
add_filter( 'xmlrpc_methods', '__return_empty_array' );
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
	if ( preg_match( '#^(?:/wp-json)?/contact-form-7/v1/contact-forms/\d+/feedback/?$#', $route ) ) {
		return $result;
	}
	return new WP_Error( 'rest_login_required', 'Login required.', array( 'status' => 401 ) );
} );

// Contact form: accept browser posts only from the live site (and from localhost on a development copy)
function ndratris_form_origins() {
	$local = array( 'http://localhost:4321', 'http://localhost:8095', 'http://localhost:8096' );
	return array_merge( array( NDRATRIS_SITE ), in_array( wp_get_environment_type(), array( 'local', 'development' ), true ) ? $local : array() );
}
// Spam: anything sent from elsewhere, with the hidden "website" box filled in, or more than 5 messages in 10 minutes
add_filter( 'wpcf7_spam', function ( $spam ) {
	if ( $spam || is_user_logged_in() ) {
		return $spam;
	}
	if ( ! in_array( (string) get_http_origin(), ndratris_form_origins(), true ) || ! empty( $_POST['website'] ) ) {
		return true;
	}
	// Link spam: more than 3 links in the message, or forum-style [url=…] / <a href> markup
	$msg = isset( $_POST['your-message'] ) ? (string) wp_unslash( $_POST['your-message'] ) : '';
	if ( preg_match_all( '#https?://|www\.#i', $msg ) > 3 || preg_match( '#\[url[=\]]|<a\s+href#i', $msg ) ) {
		return true;
	}
	$key  = 'nd_cf7_' . substr( wp_hash( isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : '' ), 0, 20 );
	$sent = (int) get_transient( $key );
	set_transient( $key, $sent + 1, 10 * MINUTE_IN_SECONDS );
	return $sent >= 5;
} );
add_filter( 'rest_pre_serve_request', function ( $served, $result, $request ) {
	if ( 0 !== strpos( $request->get_route(), '/contact-form-7/v1/' ) ) {
		return $served;
	}
	$origin  = get_http_origin();
	$allowed = ndratris_form_origins();
	header_remove( 'Access-Control-Allow-Origin' );
	header_remove( 'Access-Control-Allow-Credentials' );
	if ( $origin && in_array( $origin, $allowed, true ) ) {
		header( 'Access-Control-Allow-Origin: ' . $origin );
		header( 'Vary: Origin', false );
	}
	return $served;
}, 20, 3 );

// Captcha: Cloudflare Turnstile, switched on in Contact Form 7 → Integration. Contact Form 7 itself checks
// each message's token; the site build reads the public site key here, so the form shows the check.
add_action( 'graphql_register_types', function () {
	register_graphql_field( 'RootQuery', 'turnstileSiteKey', array(
		'type'        => 'String',
		'description' => 'Turnstile site key from Contact Form 7 → Integration (public; null while Turnstile is off)',
		'resolve'     => function () {
			if ( ! class_exists( 'WPCF7_Turnstile' ) ) {
				return null;
			}
			$service = WPCF7_Turnstile::get_instance();
			return $service->is_active() ? (string) $service->get_sitekey() : null;
		},
	) );
} );
// Adding, changing or removing the Turnstile keys rebuilds the site, so the form and Contact Form 7 agree again within minutes
add_action( 'update_option_wpcf7', function ( $old, $new ) {
	if ( ( is_array( $old ) ? ( $old['turnstile'] ?? null ) : null ) !== ( is_array( $new ) ? ( $new['turnstile'] ?? null ) : null )
		&& ! wp_next_scheduled( 'ndratris_rebuild' ) ) {
		wp_schedule_single_event( time() + 30, 'ndratris_rebuild' );
		update_option( 'ndratris_publish', array( 'saved' => time() ), false );
	}
}, 10, 2 );

// GraphQL: hide user details from logged-out requests
add_filter( 'graphql_data_is_private', function ( $is_private, $model_name ) {
	return ( 'UserObject' === $model_name && ! is_user_logged_in() ) ? true : $is_private;
}, 10, 2 );
// GraphQL: reading only. Logged-out requests can't run anything that writes or sends email (sign-ups, password resets, comments)
add_action( 'graphql_before_resolve_field', function ( $source, $args, $context, $info ) {
	if ( 'RootMutation' === $info->parentType->name && ! is_user_logged_in() ) {
		throw new \GraphQL\Error\UserError( 'Read only.' );
	}
}, 10, 4 );

// Admin speed: the background "heartbeat" asks the server every 60 s instead of every 15 s while editing
// (autosave and "someone else is editing" warnings still work), and the Dashboard skips the WordPress
// news feed and the Site Health checks, which run slow requests on a small hosting plan.
add_filter( 'heartbeat_settings', function ( $settings ) {
	$settings['interval'] = 60;
	return $settings;
} );
add_action( 'wp_dashboard_setup', function () {
	remove_meta_box( 'dashboard_primary', 'dashboard', 'side' );
	remove_meta_box( 'dashboard_site_health', 'dashboard', 'normal' );
}, 20 );

// No comments, and login errors don't say whether the username exists
add_filter( 'comments_open', '__return_false', 20 );
add_filter( 'login_errors', function () {
	return 'Wrong username or password.';
} );
