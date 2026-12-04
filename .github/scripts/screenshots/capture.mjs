/**
 * Capture the screenshots in docs/screenshots/ from a WordPress prepared by
 * seed.php.
 *
 * Usage:
 *   node .github/scripts/screenshots/capture.mjs <base-url> [out-dir]
 *
 * The admin account is read from IE_SHOT_USER / IE_SHOT_PASS (default
 * admin / admin, which is what a throwaway install uses). IE_SHOT_RESOLVE
 * maps the base URL's host to a local address (`127.0.0.1:8891`), so the
 * site runs under a fictitious domain and the addresses in the shots stay
 * neutral.
 *
 * Every name, date, RF, CPF and RA typed into the forms is invented. A form
 * is shot as its own element; a settings tab as the whole admin page.
 */

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [ base, outDir = 'docs/screenshots' ] = process.argv.slice( 2 );
if ( ! base ) {
	console.error( 'Usage: node capture.mjs <base-url> [out-dir]' );
	process.exit( 1 );
}
const user = process.env.IE_SHOT_USER || 'admin';
const pass = process.env.IE_SHOT_PASS || 'admin';
mkdirSync( outDir, { recursive: true } );

async function open( page, url ) {
	await page.goto( url );
	await page.waitForLoadState( 'networkidle' );
}

async function shot( page, name, full = false ) {
	// Park the pointer where it hovers nothing: the top-left corner opens the
	// admin bar's WordPress menu.
	const { width, height } = page.viewportSize();
	await page.mouse.move( width - 1, height - 1 );
	await page.waitForTimeout( 400 );
	const path = join( outDir, `${ name }.png` );
	await ( full ? page.screenshot( { path, fullPage: true } ) : page.locator( '.ie-generator' ).first().screenshot( { path } ) );
	console.log( name );
}

async function fill( page, values ) {
	for ( const [ key, value ] of Object.entries( values ) ) {
		await page.fill( `.ie-form [name="${ key }"]`, value );
	}
}

const find = ( page ) => page.click( '.ie-form .ie-submit' );

const resolve = process.env.IE_SHOT_RESOLVE;
const browser = await chromium.launch(
	resolve ? { args: [ `--host-resolver-rules=MAP ${ new URL( base ).hostname } ${ resolve }` ] } : {}
);
const visitor = await ( await browser.newContext( { viewport: { width: 646, height: 900 } } ) ).newPage();

// City schools: a student's address, a teacher's from the RF, and the errors.
await open( visitor, `${ base }/institutional-email/` );
await fill( visitor, { name: 'Maria Aparecida da Silva', birthDate: '2012-07-03' } );
await find( visitor );
await shot( visitor, '1-students' );

await open( visitor, `${ base }/institutional-email-teachers/` );
await visitor.check( '.ie-network input[value="direct"]' );
await fill( visitor, { name: 'João dos Santos Oliveira', rf: '518.178-0' } );
await find( visitor );
await shot( visitor, '2-teachers' );

await open( visitor, `${ base }/institutional-email-teachers/` );
await fill( visitor, { name: 'Ana', cpf: '123.456.789-00' } );
await find( visitor );
await visitor.focus( '.ie-form [name="name"]' );
await shot( visitor, '3-errors' );

// State schools: a student's address from the RA, and the teachers' link.
await open( visitor, `${ base }/institutional-email-state/` );
await fill( visitor, { ra: '123456789', raDigit: 'X', birthDate: '2012-07-03' } );
await find( visitor );
await shot( visitor, '8-state-students' );

await open( visitor, `${ base }/institutional-email-state/` );
await visitor.selectOption( '.ie-profile', 'teachers' );
await shot( visitor, '9-state-teachers' );

// The settings, one tab at a time.
const admin = await ( await browser.newContext( { viewport: { width: 1280, height: 900 } } ) ).newPage();
await admin.goto( `${ base }/wp-login.php` );
await admin.fill( '#user_login', user );
await admin.fill( '#user_pass', pass );
await Promise.all( [ admin.waitForNavigation(), admin.click( '#wp-submit' ) ] );
for ( const [ name, tab ] of [
	[ '4-general', 'general' ],
	[ '5-rules', 'rules' ],
	[ '6-texts', 'texts' ],
	[ '7-documentation', 'documentation' ],
	[ '10-design', 'design' ],
] ) {
	await open( admin, `${ base }/wp-admin/options-general.php?page=institutional-email&tab=${ tab }` );
	await shot( admin, name, true );
}

await browser.close();
