<?php
/**
 * Front-end embed of the Mira widget.
 *
 * @package Mira
 */

declare( strict_types=1 );

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Final class Mira_Embed
 *
 * Injects the widget bootstrap exactly like the documented embed snippet:
 *
 *   <script>window.MIRA_TENANT_ID="...";window.MIRA_API_URL="...";</script>
 *   <script async src="https://api.mira.app/mira-widget.js"></script>
 *
 * The first script is added via wp_add_inline_script( 'before' ) and the second
 * is the queued handle, so WordPress keeps dependency/ordering intact. A
 * [mira_chat] shortcode and a <noscript> fallback are also provided.
 */
final class Mira_Embed {

	/** Whether the widget handle has already been enqueued during this request. */
	private bool $script_enqueued = false;

	/**
	 * Register hooks.
	 */
	public function __construct() {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_assets' ) );
		add_action( 'wp_footer', array( $this, 'render_fallback' ), 5 );
		add_action( 'init', array( $this, 'register_shortcode' ) );
	}

	/**
	 * Decide whether the widget should be injected on this request.
	 *
	 * Rules:
	 *  - the widget toggle must be enabled and a tenant ID configured;
	 *  - never inside wp-admin;
	 *  - logged-in visitors must have the basic `read` capability (this keeps
	 *    the widget away from capabilities-restricted/anonymous admin contexts);
	 *  - the `mira_embed_should_load` filter has the final say.
	 */
	public function should_load(): bool {
		if ( is_admin() ) {
			return false;
		}

		if ( ! (bool) Mira_Settings::get( 'widget_enabled', 0 ) ) {
			return false;
		}

		if ( '' === trim( (string) Mira_Settings::get( 'tenant_id', '' ) ) ) {
			return false;
		}

		if ( is_user_logged_in() && ! current_user_can( 'read' ) ) {
			return false;
		}

		/** @var bool $load */
		$load = apply_filters( 'mira_embed_should_load', true, Mira_Settings::get( 'tenant_id' ) );

		return (bool) $load;
	}

	/**
	 * Queue the widget script plus its inline configuration.
	 */
	public function enqueue_assets(): void {
		if ( $this->script_enqueued || ! $this->should_load() ) {
			return;
		}

		$this->enqueue_widget_script();
	}

	/**
	 * Enqueue script, stylesheet, and inline bootstrap (no capability checks).
	 */
	private function enqueue_widget_script(): void {
		if ( $this->script_enqueued ) {
			return;
		}

		$config = self::get_widget_config();

		wp_enqueue_style(
			'mira-wp',
			MIRA_PLUGIN_URL . 'assets/mira-wp.css',
			array(),
			MIRA_PLUGIN_VERSION
		);

		wp_enqueue_script(
			'mira-widget',
			self::get_script_url(),
			array(),
			MIRA_PLUGIN_VERSION,
			true
		);

		// `before` makes the globals available before the async widget executes.
		wp_add_inline_script( 'mira-widget', self::get_bootstrap_js( $config ), 'before' );

		$this->script_enqueued = true;
	}

	/**
	 * Absolute URL of the widget bundle served by the Mira API.
	 */
	public static function get_script_url(): string {
		return trailingslashit( Mira_Settings::get_api_url() ) . 'mira-widget.js';
	}

	/**
	 * Public widget configuration.
	 *
	 * NOTE: the API key is deliberately excluded — it is a server-only secret.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_widget_config(): array {
		$consent_mode = (string) Mira_Settings::get( 'consent_mode', 'none' );
		$avatar       = (string) Mira_Settings::get( 'avatar_url', '' );

		// Keys matching the widget bundle's own window.MIRA_CONFIG interface.
		$config = array(
			'tenantId'     => (string) Mira_Settings::get( 'tenant_id', '' ),
			'apiBase'      => Mira_Settings::get_api_url(),
			'storeUrl'     => home_url( '/' ),
			'customerId'   => '',
			'name'         => 'Mira',
			'avatar'       => '' !== $avatar ? $avatar : '🤖',
			'primaryColor' => (string) Mira_Settings::get( 'primary_color', '#7C5CFC' ),
			'greeting'     => '',
			'position'     => (string) Mira_Settings::get( 'position', 'bottom-right' ),
			'autoMinimize' => (bool) Mira_Settings::get( 'auto_minimize', 1 ),
			'requireConsent' => 'none' !== $consent_mode,

			// WordPress-only extras, available under window.MIRA_WIDGET_CONFIG.
			'apiUrl'       => Mira_Settings::get_api_url(),
			'widgetEnabled'=> (bool) Mira_Settings::get( 'widget_enabled', 1 ),
			'avatarUrl'    => $avatar,
			'theme'        => (string) Mira_Settings::get( 'theme', 'light' ),
			'consentMode'  => $consent_mode,
		);

		// Tie conversations to the shopper's WooCommerce cart when available.
		if ( class_exists( 'Mira_WooCommerce' ) && Mira_WooCommerce::is_available() ) {
			$config['sessionId']  = Mira_WooCommerce::get_session_id();
			$config['customerId'] = $config['sessionId'];
		}

		/**
		 * Filter the configuration handed to the widget script.
		 *
		 * @param array<string, mixed> $config Widget configuration.
		 */
		return wp_parse_args( (array) apply_filters( 'mira_widget_config', $config ), $config );
	}

	/**
	 * Build the inline bootstrap JavaScript.
	 *
	 * @param array<string, mixed> $config Widget configuration.
	 */
	private static function get_bootstrap_js( array $config ): string {
		$flags = JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;

		$tenant  = (string) wp_json_encode( (string) ( $config['tenantId'] ?? '' ), $flags );
		$api     = (string) wp_json_encode( (string) ( $config['apiUrl'] ?? MIRA_DEFAULT_API_URL ), $flags );
		$store   = (string) wp_json_encode( (string) ( $config['storeUrl'] ?? home_url( '/' ) ), $flags );
		$json    = (string) wp_json_encode( $config, $flags );

		return sprintf(
			'window.MIRA_TENANT_ID=%s;window.MIRA_API_URL=%s;window.MIRA_STORE_URL=%s;window.MIRA_CONFIG=%s;window.MIRA_WIDGET_CONFIG=%s;',
			$tenant,
			$api,
			$store,
			$json,
			$json
		);
	}

	/**
	 * Register the [mira_chat] shortcode.
	 */
	public function register_shortcode(): void {
		add_shortcode( 'mira_chat', array( $this, 'render_shortcode' ) );
	}

	/**
	 * Render a widget mount point.
	 *
	 * Shortcode attributes:
	 *  - id:    DOM id (default `mira-chat`).
	 *  - class: extra CSS classes (default `mira-chat-container`).
	 *  - label: accessible label for the fallback link.
	 *
	 * @param array<string, string>|string $atts    Shortcode attributes.
	 * @param string                       $content Enclosed content (unused).
	 * @return string
	 */
	public function render_shortcode( $atts = array(), string $content = '' ): string {
		$atts = shortcode_atts(
			array(
				'id'    => 'mira-chat',
				'class' => 'mira-chat-container',
				'label' => __( 'Ask Mira', MIRA_TEXT_DOMAIN ),
			),
			is_array( $atts ) ? $atts : array(),
			'mira_chat'
		);

		$config = self::get_widget_config();

		// An explicit shortcode should still work if the automatic embed was
		// skipped because enqueue_scripts had already fired (e.g. in a block).
		if ( ! $this->script_enqueued && '' !== (string) $config['tenantId'] ) {
			$this->enqueue_widget_script();
		}

		$attributes = array(
			'id'                   => sanitize_html_class( (string) $atts['id'] ),
			'class'                => 'mira-chat-container ' . sanitize_html_class( (string) $atts['class'] ),
			'data-mira-tenant-id'  => (string) $config['tenantId'],
			'data-mira-api-url'    => (string) $config['apiUrl'],
			'data-mira-theme'      => (string) $config['theme'],
			'data-mira-position'   => (string) $config['position'],
			'data-mira-color'      => (string) $config['primaryColor'],
			'data-mira-consent'    => (string) $config['consentMode'],
		);

		$html = '<div';
		foreach ( $attributes as $name => $value ) {
			$html .= ' ' . esc_attr( $name ) . '="' . esc_attr( $value ) . '"';
		}
		$html .= '>';
		$html .= '<noscript><a class="mira-fallback-button mira-fallback-button--inline" href="' . esc_url( self::get_fallback_url() ) . '">' . esc_html( (string) $atts['label'] ) . '</a></noscript>';
		$html .= '</div>';

		return $html;
	}

	/**
	 * Fallback destination used when JavaScript is unavailable.
	 */
	public static function get_fallback_url(): string {
		$tenant = rawurlencode( (string) Mira_Settings::get( 'tenant_id', '' ) );
		$url    = trailingslashit( Mira_Settings::get_api_url() ) . 'widget/fallback?tenant_id=' . $tenant;

		/** @var string $url */
		$url = apply_filters( 'mira_fallback_url', $url );

		return is_string( $url ) ? $url : '';
	}

	/**
	 * Output a small "Ask Mira" button for JS-disabled browsers.
	 *
	 * The <noscript> wrapper guarantees it is invisible to normal visitors.
	 */
	public function render_fallback(): void {
		if ( ! $this->should_load() ) {
			return;
		}

		echo '<noscript><div class="mira-fallback"><a class="mira-fallback-button" href="' . esc_url( self::get_fallback_url() ) . '" rel="noopener noreferrer">' . esc_html__( 'Ask Mira', MIRA_TEXT_DOMAIN ) . '</a></div></noscript>';
	}
}
