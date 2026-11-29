<?php
/**
 * Plugin Name: Mira – AI Shopping Companion
 * Plugin URI:  https://mira.app
 * Description: Adds the Mira AI shopping companion widget to your store, syncs WooCommerce catalog events, and exposes a small REST API for product syncing.
 * Version:     1.0.0
 * Requires at least: 6.0
 * Requires PHP:      8.1
 * Author:      Mira
 * Author URI:  https://mira.app
 * License:     GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: mira-ai-shopping-companion
 * Domain Path: /languages
 *
 * @package Mira
 */

declare( strict_types=1 );

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Prevent direct access.
}

/*
 * --------------------------------------------------------------------------
 * Constants
 * --------------------------------------------------------------------------
 * These are intentionally simple, globally available constants so that every
 * include can refer to the plugin path/URL without re-discovering them.
 */
define( 'MIRA_PLUGIN_VERSION', '1.0.0' );
define( 'MIRA_PLUGIN_FILE', __FILE__ );
define( 'MIRA_PLUGIN_BASENAME', plugin_basename( __FILE__ ) );
define( 'MIRA_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'MIRA_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'MIRA_TEXT_DOMAIN', 'mira-ai-shopping-companion' );
define( 'MIRA_DEFAULT_API_URL', 'https://api.mira.app' );

/*
 * --------------------------------------------------------------------------
 * Includes
 * --------------------------------------------------------------------------
 * Order matters only in that Mira_Settings must be loadable before the
 * activation hook uses its defaults. All classes guard their own dependencies.
 */
require_once MIRA_PLUGIN_DIR . 'includes/class-mira-settings.php';
require_once MIRA_PLUGIN_DIR . 'includes/class-mira-embed.php';
require_once MIRA_PLUGIN_DIR . 'includes/class-mira-woocommerce.php';
require_once MIRA_PLUGIN_DIR . 'includes/class-mira-rest.php';

/**
 * Activation callback.
 *
 * Creates the settings record with safe defaults. Nothing destructive happens
 * here: deactivating or reactivating never removes a tenant's configuration.
 */
function mira_plugin_activate(): void {
	$defaults = Mira_Settings::get_defaults();
	add_option( Mira_Settings::OPTION_KEY, $defaults, '', 'yes' );

	// Flush so any rewrite/REST rules registered by the plugin are exposed.
	flush_rewrite_rules( false );
}
register_activation_hook( MIRA_PLUGIN_FILE, 'mira_plugin_activate' );

/**
 * Deactivation callback.
 *
 * Only clears cached rewrite rules. Settings and tenant data are preserved so
 * that re-activating the plugin restores the previous configuration.
 */
function mira_plugin_deactivate(): void {
	flush_rewrite_rules( false );
}
register_deactivation_hook( MIRA_PLUGIN_FILE, 'mira_plugin_deactivate' );

/**
 * Bootstrap / integration coordinator.
 *
 * The class name is retained for backwards compatibility with early builds
 * that used this as the WooCommerce bootstrap; it now wires up every component
 * of the plugin (settings UI, embed, commerce events, REST API).
 */
final class Mira_WooCommerce_Integration {

	/** @var Mira_WooCommerce_Integration|null Singleton instance. */
	private static ?Mira_WooCommerce_Integration $instance = null;

	/** @var Mira_Settings|null Settings controller. */
	private ?Mira_Settings $settings = null;

	/** @var Mira_Embed|null Embed controller. */
	private ?Mira_Embed $embed = null;

	/** @var Mira_REST|null REST controller. */
	private ?Mira_REST $rest = null;

	/** @var Mira_WooCommerce|null WooCommerce controller (null when WC absent). */
	private ?Mira_WooCommerce $woocommerce = null;

	/**
	 * Retrieve the single bootstrap instance.
	 */
	public static function instance(): Mira_WooCommerce_Integration {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Private constructor: register early hooks only.
	 */
	private function __construct() {
		add_action( 'plugins_loaded', array( $this, 'load_textdomain' ), 5 );
		add_action( 'init', array( $this, 'bootstrap' ), 5 );
	}

	/**
	 * Load translations from /languages (if a translation pack is provided).
	 */
	public function load_textdomain(): void {
		load_plugin_textdomain(
			MIRA_TEXT_DOMAIN,
			false,
			dirname( MIRA_PLUGIN_BASENAME ) . '/languages'
		);
	}

	/**
	 * Instantiate all components once WordPress is ready.
	 *
	 * WooCommerce is feature-detected: the plugin remains fully usable (widget
	 * + REST status) on sites without WooCommerce installed.
	 */
	public function bootstrap(): void {
		$this->settings = new Mira_Settings();
		$this->embed    = new Mira_Embed();
		$this->rest     = new Mira_REST();

		if ( Mira_WooCommerce::is_available() ) {
			$this->woocommerce = new Mira_WooCommerce();
		}

		/**
		 * Fires after all Mira components have been initialised.
		 *
		 * @param Mira_WooCommerce_Integration $integration Bootstrap instance.
		 */
		do_action( 'mira_initialized', $this );
	}

	/** @return Mira_Settings|null */
	public function settings(): ?Mira_Settings {
		return $this->settings;
	}

	/** @return Mira_Embed|null */
	public function embed(): ?Mira_Embed {
		return $this->embed;
	}

	/** @return Mira_REST|null */
	public function rest(): ?Mira_REST {
		return $this->rest;
	}

	/** @return Mira_WooCommerce|null */
	public function woocommerce(): ?Mira_WooCommerce {
		return $this->woocommerce;
	}
}

/**
 * Public accessor for the bootstrap instance.
 *
 * Usage: mira()->settings() etc.
 */
function mira(): Mira_WooCommerce_Integration {
	return Mira_WooCommerce_Integration::instance();
}

// Kick everything off.
mira();
