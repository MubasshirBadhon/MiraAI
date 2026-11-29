<?php
/**
 * Mira widget embed helper — framework agnostic (plain PHP, no WordPress required).
 *
 * Renders the standard two-script embed snippet:
 *
 *   <script>window.MIRA_TENANT_ID="...";window.MIRA_API_URL="...";...</script>
 *   <script async src="https://api.mira.app/mira-widget.js"></script>
 *
 * All values interpolated into HTML attributes pass through htmlspecialchars(),
 * and all values interpolated into JavaScript pass through JSON encoding with
 * JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT so a hostile
 * tenant id / config value cannot break out of the inline <script> block.
 *
 * Drop this file into your project and `require` it from a template/layout.
 */

declare( strict_types=1 );

if ( ! class_exists( 'MiraWidgetEmbed' ) ) {

	final class MiraWidgetEmbed {

		public const DEFAULT_API_URL = 'https://api.mira.app';

		/**
		 * Build the complete, safe embed snippet.
		 *
		 * @param string      $tenant_id   Public tenant id from the Mira dashboard (required).
		 * @param string      $api_url     Mira API base URL, with or without trailing slash.
		 * @param string|null $customer_id Opaque logged-in customer id, or null for guests.
		 * @param array       $config      Extra widget config (position, primaryColor, avatar,
		 *                                autoMinimize, voice, name, greeting, currency,
		 *                                requireConsent, storeUrl, ...).
		 * @return string HTML ready to echo inside <body>.
		 */
		public static function render(
			string $tenant_id,
			string $api_url = self::DEFAULT_API_URL,
			?string $customer_id = null,
			array $config = array()
		): string {
			if ( '' === trim( $tenant_id ) ) {
				return '<!-- Mira: a tenant id is required -->';
			}

			$api_base = rtrim( $api_url, "/ \t\n\r\0\x0B" );
			if ( '' === $api_base ) {
				$api_base = self::DEFAULT_API_URL;
			}

			$defaults = array(
				'tenantId'      => $tenant_id,
				'apiBase'       => $api_base,
				'storeUrl'      => '',
				'customerId'    => $customer_id ?? '',
				'name'          => 'Mira',
				'avatar'        => '🤖',
				'primaryColor'  => '#7C5CFC',
				'position'      => 'bottom-right',
				'autoMinimize'  => true,
				'requireConsent'=> true,
				'currency'      => 'USD',
				'voice'         => false,
			);
			$cfg      = array_merge( $defaults, $config );

			$script_url = self::script_url( (string) $cfg['apiBase'] );
			$src        = self::attr( $script_url );

			// Match the globals used by the widget bundle. data-* attributes are
			// included as well so branding works with every widget version.
			$attributes = array(
				'data-tenant'        => (string) $cfg['tenantId'],
				'data-api'           => (string) $cfg['apiBase'],
				'data-customer-id'   => (string) $cfg['customerId'],
				'data-position'      => (string) $cfg['position'],
				'data-color'         => (string) $cfg['primaryColor'],
				'data-avatar'        => (string) $cfg['avatar'],
				'data-auto-minimize' => self::bool_string( $cfg['autoMinimize'] ),
			);

			$data_attrs = '';
			foreach ( $attributes as $name => $value ) {
				$data_attrs .= ' ' . $name . '="' . self::attr( $value ) . '"';
			}

			$bootstrap = self::bootstrap_js( $cfg );
			$fallback  = self::attr(
				rtrim( (string) $cfg['apiBase'], '/' ) . '/widget/fallback?tenant_id=' . rawurlencode( (string) $cfg['tenantId'] )
			);

			return "<script>{$bootstrap}</script>\n"
				. '<script async src="' . $src . '"' . $data_attrs . "></script>\n"
				. '<noscript><a href="' . $fallback . '" rel="noopener noreferrer">Ask Mira</a></noscript>';
		}

		/**
		 * Widget bundle URL for a given API base.
		 */
		public static function script_url( string $api_url ): string {
			return rtrim( $api_url, "/ \t\n\r\0\x0B" ) . '/mira-widget.js';
		}

		/**
		 * Inline bootstrap assigning the Mira window globals.
		 *
		 * @param array<string, mixed> $cfg Merged widget config.
		 */
		public static function bootstrap_js( array $cfg ): string {
			return sprintf(
				'window.MIRA_TENANT_ID=%s;window.MIRA_API_URL=%s;window.MIRA_STORE_URL=%s;window.MIRA_CUSTOMER_ID=%s;window.MIRA_CONFIG=%s;',
				self::json( (string) ( $cfg['tenantId'] ?? '' ) ),
				self::json( (string) ( $cfg['apiBase'] ?? self::DEFAULT_API_URL ) ),
				self::json( (string) ( $cfg['storeUrl'] ?? '' ) ),
				self::json( (string) ( $cfg['customerId'] ?? '' ) ),
				self::json( $cfg )
			);
		}

		/**
		 * JSON-encode for an inline <script> context. wp_json_encode is used
		 * when WordPress happens to be loaded, but is never required.
		 *
		 * @param mixed $value Value to encode.
		 */
		private static function json( $value ): string {
			$flags = JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
			if ( defined( 'JSON_INVALID_UTF8_SUBSTITUTE' ) ) {
				$flags |= JSON_INVALID_UTF8_SUBSTITUTE;
			}

			$encoded = function_exists( 'wp_json_encode' )
				? wp_json_encode( $value, $flags )
				: json_encode( $value, $flags );

			return is_string( $encoded ) ? $encoded : 'null';
		}

		/**
		 * Escape a value for use inside a double-quoted HTML attribute.
		 */
		private static function attr( string $value ): string {
			return htmlspecialchars( $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8' );
		}

		/**
		 * Normalise booleans for data-* attributes.
		 *
		 * @param mixed $value Boolean-ish config value.
		 */
		private static function bool_string( $value ): string {
			return ( true === $value || 'true' === $value || 1 === $value || '1' === $value )
				? 'true'
				: 'false';
		}
	}
}

if ( ! function_exists( 'mira_widget_snippet' ) ) {
	/**
	 * Shortcut for MiraWidgetEmbed::render().
	 *
	 * @param string      $tenant_id   Public tenant id.
	 * @param string      $api_url     Mira API base URL.
	 * @param string|null $customer_id Opaque logged-in customer id.
	 * @param array       $config      Optional appearance/behaviour overrides.
	 */
	function mira_widget_snippet(
		string $tenant_id,
		string $api_url = MiraWidgetEmbed::DEFAULT_API_URL,
		?string $customer_id = null,
		array $config = array()
	): string {
		return MiraWidgetEmbed::render( $tenant_id, $api_url, $customer_id, $config );
	}
}
