<?php
/**
 * Prepares a throwaway WordPress for the screenshots in docs/screenshots/:
 * activates the plugin and publishes three pages, the profile selector of
 * the city schools (/institutional-email/), the teachers' form alone
 * (/institutional-email-teachers/) and the state schools' selector
 * (/institutional-email-state/).
 *
 * Usage: php seed.php /path/to/wp-load.php
 *
 * The plugin stores no personal data, so there is nothing else to seed: what
 * the forms show is typed by capture.mjs, and it is invented.
 *
 * @package InstitutionalEmail
 */

// phpcs:ignoreFile -- Developer tooling that never ships (.distignore drops .github/); it writes to a throwaway site from the command line.

if ( 'cli' !== PHP_SAPI ) {
	exit( 1 );
}
if ( empty( $argv[1] ) || ! is_file( $argv[1] ) ) {
	fwrite( STDERR, "Usage: php seed.php /path/to/wp-load.php\n" );
	exit( 1 );
}

require $argv[1];
require_once ABSPATH . 'wp-admin/includes/plugin.php';

activate_plugin( 'institutional-email/institutional-email.php' );

$pages = array(
	'institutional-email'          => array( 'Institutional email', '[institutional_email]' ),
	'institutional-email-teachers' => array( 'Teachers\' institutional email', '[institutional_email form="teachers"]' ),
	'institutional-email-state'    => array( 'State schools\' institutional email', '[institutional_email network="state"]' ),
);
foreach ( $pages as $slug => $page ) {
	if ( ! get_page_by_path( $slug ) ) {
		wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => $page[0],
				'post_name'    => $slug,
				'post_content' => '<!-- wp:shortcode -->' . $page[1] . '<!-- /wp:shortcode -->',
			)
		);
	}
	echo home_url( '/' . $slug . '/' ), "\n";
}
