<?php
/**
 * REST endpoints for Mira product syncing and status checks.
 *
 * @package Mira
 */

declare( strict_types=1 );

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Final class Mira_REST
 *
 * Routes:
 *  GET /wp-json/mira/v1/products  – normalised store products (manage_options)
 *  GET /wp-json/mira/v1/status    – plugin/config health (manage_options)
 *
 * Authentication: a logged-in user with the `manage_options` capability. When
 * the request carries an X-WP-Nonce header it is also verified against the
 * `wp_rest` action. Hosts that authenticate with application passwords can set
 * the `mira_rest_require_nonce` filter to `true` to mandate the nonce.
 */
final class Mira_REST {

	/** REST namespace. */
	public const REST_NAMESPACE = 'mira/v1';

	/**
	 * Register the rest_api_init hook.
	 */
	public function __construct() {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	/**
	 * Register both endpoints.
	 */
	public function register_routes(): void {
		register_rest_route(
			self::REST_NAMESPACE,
			'/products',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $this, 'get_products' ),
				'permission_callback' => array( $this, 'check_permission' ),
				'args'                => array(
					'per_page' => array(
						'description'       => __( 'Products per page (1–100).', MIRA_TEXT_DOMAIN ),
						'type'              => 'integer',
						'minimum'           => 1,
						'maximum'           => 100,
						'default'           => 25,
						'sanitize_callback' => 'absint',
					),
					'page'     => array(
						'description'       => __( 'Page number, starting at 1.', MIRA_TEXT_DOMAIN ),
						'type'              => 'integer',
						'minimum'           => 1,
						'default'           => 1,
						'sanitize_callback' => 'absint',
					),
					'search'   => array(
						'description'       => __( 'Optional search term.', MIRA_TEXT_DOMAIN ),
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
					),
					'category' => array(
						'description'       => __( 'Optional product category slug.', MIRA_TEXT_DOMAIN ),
						'type'              => 'string',
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			)
		);

		register_rest_route(
			self::REST_NAMESPACE,
			'/status',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $this, 'get_status' ),
				'permission_callback' => array( $this, 'check_permission' ),
			)
		);
	}

	/**
	 * Capability + optional nonce verification.
	 *
	 * @param \WP_REST_Request $request Incoming request.
	 */
	public function check_permission( \WP_REST_Request $request ): bool {
		if ( ! is_user_logged_in() || ! current_user_can( Mira_Settings::CAPABILITY ) ) {
			return false;
		}

		$nonce = $request->get_header( 'X-WP-Nonce' );

		if ( is_string( $nonce ) && '' !== $nonce ) {
			// A supplied nonce must always be valid for the wp_rest action.
			return (bool) wp_verify_nonce( sanitize_text_field( wp_unslash( $nonce ) ), 'wp_rest' );
		}

		/** @var bool $require_nonce */
		$require_nonce = apply_filters( 'mira_rest_require_nonce', false );

		return ! (bool) $require_nonce;
	}

	/**
	 * Return normalised products for catalog syncing.
	 *
	 * @param \WP_REST_Request $request Incoming request.
	 */
	public function get_products( \WP_REST_Request $request ): \WP_REST_Response {
		$per_page = absint( $request->get_param( 'per_page' ) );
		$page     = absint( $request->get_param( 'page' ) );
		$per_page = max( 1, min( 100, $per_page ) );
		$page     = max( 1, $page );

		$raw_search   = $request->get_param( 'search' );
		$raw_category = $request->get_param( 'category' );
		$search       = is_scalar( $raw_search ) ? sanitize_text_field( (string) $raw_search ) : '';
		$category     = is_scalar( $raw_category ) ? sanitize_text_field( (string) $raw_category ) : '';

		$products = array();
		if ( class_exists( 'Mira_WooCommerce' ) && Mira_WooCommerce::is_available() ) {
			$args = array(
				'status'  => 'publish',
				'limit'   => $per_page,
				'page'    => $page,
				'orderby' => 'date',
				'order'   => 'DESC',
			);

			if ( '' !== $search ) {
				$args['search'] = $search;
			}
			if ( '' !== $category ) {
				$args['category'] = array( $category );
			}

			$products = Mira_WooCommerce::normalize_products( (array) wc_get_products( $args ) );
		}

		$response = new \WP_REST_Response(
			array(
				'products'  => $products,
				'count'     => count( $products ),
				'page'      => $page,
				'per_page'  => $per_page,
				'tenant_id' => (string) Mira_Settings::get( 'tenant_id', '' ),
			),
			200
		);
		$response->header( 'Cache-Control', 'no-store' );

		return $response;
	}

	/**
	 * Return non-sensitive integration status information.
	 *
	 * Deliberately omits the API key and tenant secret material.
	 *
	 * @param \WP_REST_Request $request Incoming request.
	 */
	public function get_status( \WP_REST_Request $request ): \WP_REST_Response {
		$status = array(
			'plugin'            => 'mira-ai-shopping-companion',
			'version'           => MIRA_PLUGIN_VERSION,
			'widget_enabled'    => (bool) Mira_Settings::get( 'widget_enabled', 0 ),
			'tenant_configured' => '' !== trim( (string) Mira_Settings::get( 'tenant_id', '' ) ),
			'api_key_configured'=> '' !== (string) Mira_Settings::get( 'api_key', '' ),
			'api_url'           => Mira_Settings::get_api_url(),
			'woocommerce_active'=> class_exists( 'Mira_WooCommerce' ) && Mira_WooCommerce::is_available(),
			'rest_namespace'    => self::REST_NAMESPACE,
			'site_url'          => home_url( '/' ),
			'timestamp'         => gmdate( 'c' ),
		);

		/** @var array<string, mixed> $status */
		$status = apply_filters( 'mira_rest_status', $status );

		$response = new \WP_REST_Response( is_array( $status ) ? $status : array(), 200 );
		$response->header( 'Cache-Control', 'no-store' );

		return $response;
	}
}
