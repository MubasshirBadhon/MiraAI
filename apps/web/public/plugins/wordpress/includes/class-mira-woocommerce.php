<?php
/**
 * WooCommerce integration for Mira.
 *
 * @package Mira
 */

declare( strict_types=1 );

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Final class Mira_WooCommerce
 *
 * Sends anonymised cart/order events to the Mira SaaS API and exposes helpers
 * that normalise products for both the widget and the REST API. All methods are
 * no-ops when WooCommerce is not active; the plugin itself still works.
 *
 * Privacy: no customer name, email, address, IP, or payment data is ever sent.
 * Only catalog data, quantities, totals and a random per-session identifier.
 */
final class Mira_WooCommerce {

	/** WooCommerce session key holding the random conversation/session id. */
	public const SESSION_KEY = 'mira_session_id';

	/** @var string Generated per request when WC session is unavailable. */
	private static string $fallback_session_id = '';

	/**
	 * Register hooks (only when WooCommerce is available).
	 */
	public function __construct() {
		if ( ! self::is_available() ) {
			return;
		}

		// Tie an anonymous session id to cart items and later order line items.
		add_filter( 'woocommerce_add_cart_item_data', array( $this, 'add_session_to_cart_item' ), 10, 4 );
		add_filter( 'woocommerce_get_item_data', array( $this, 'show_session_in_cart_item' ), 10, 2 );
		add_action( 'woocommerce_checkout_create_order_line_item', array( $this, 'save_session_to_order_item' ), 10, 4 );

		// Commerce events.
		add_action( 'woocommerce_add_to_cart', array( $this, 'on_add_to_cart' ), 10, 6 );
		add_action( 'woocommerce_checkout_order_created', array( $this, 'on_order_created' ), 10, 1 );
	}

	/**
	 * Feature detection: WooCommerce active and public helper functions present.
	 */
	public static function is_available(): bool {
		return class_exists( 'WooCommerce' ) && function_exists( 'wc_get_products' );
	}

	/**
	 * Return a stable, anonymous session identifier for this shopper.
	 *
	 * The id is stored in the WooCommerce session so it survives page views and
	 * can be attached to cart items/orders. A transient in-memory UUID is used
	 * when no session is initialised (REST requests, cron, admin contexts).
	 */
	public static function get_session_id(): string {
		if ( ! self::is_available() || null === WC()->session ) {
			return self::get_fallback_session_id();
		}

		try {
			$id = WC()->session->get( self::SESSION_KEY );
			if ( ! is_string( $id ) || '' === $id ) {
				$id = self::new_uuid();
				WC()->session->set( self::SESSION_KEY, $id );
			}

			return $id;
		} catch ( \Throwable $e ) {
			// Session cookie not available yet (headers already sent, etc.).
			return self::get_fallback_session_id();
		}
	}

	/**
	 * Generate an RFC 4122 v4 identifier with a safe native fallback.
	 */
	private static function new_uuid(): string {
		if ( function_exists( 'wp_generate_uuid4' ) ) {
			return wp_generate_uuid4();
		}

		return sprintf(
			'%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
			random_int( 0, 0xffff ),
			random_int( 0, 0xffff ),
			random_int( 0, 0xffff ),
			random_int( 0, 0x0fff ) | 0x4000,
			random_int( 0, 0x3fff ) | 0x8000,
			random_int( 0, 0xffff ),
			random_int( 0, 0xffff ),
			random_int( 0, 0xffff )
		);
	}

	/**
	 * Request-scoped fallback identifier.
	 */
	private static function get_fallback_session_id(): string {
		if ( '' === self::$fallback_session_id ) {
			self::$fallback_session_id = self::new_uuid();
		}

		return self::$fallback_session_id;
	}

	/**
	 * Store the session id on each cart item so it can be copied to the order.
	 *
	 * @param array<string, mixed> $cart_item_data Cart item data.
	 * @param int                  $product_id     Product ID.
	 * @param int                  $variation_id   Variation ID (0 when simple).
	 * @param int                  $quantity       Added quantity.
	 * @return array<string, mixed>
	 */
	public function add_session_to_cart_item( array $cart_item_data, $product_id = 0, $variation_id = 0, $quantity = 1 ): array {
		$cart_item_data[ self::SESSION_KEY ] = self::get_session_id();

		return $cart_item_data;
	}

	/**
	 * Optionally surface the session id in the cart for support/debugging.
	 *
	 * @param array<int, array<string, mixed>> $item_data Existing item meta rows.
	 * @param array<string, mixed>             $cart_item Cart item.
	 * @return array<int, array<string, mixed>>
	 */
	public function show_session_in_cart_item( array $item_data, array $cart_item ): array {
		/** @var bool $show */
		$show = apply_filters( 'mira_show_session_in_cart', false );

		if ( ! $show || empty( $cart_item[ self::SESSION_KEY ] ) ) {
			return $item_data;
		}

		$item_data[] = array(
			'name'  => __( 'Mira session', MIRA_TEXT_DOMAIN ),
			'value' => sanitize_text_field( (string) $cart_item[ self::SESSION_KEY ] ),
		);

		return $item_data;
	}

	/**
	 * Persist the cart session id as hidden order line-item meta.
	 *
	 * @param \WC_Order_Item_Product $item         Line item being created.
	 * @param string                 $cart_item_key Cart item key.
	 * @param array<string, mixed>   $values        Cart item values.
	 * @param \WC_Order              $order         Order being created.
	 */
	public function save_session_to_order_item( $item, string $cart_item_key, array $values, $order ): void {
		if ( ! is_object( $item ) || ! method_exists( $item, 'add_meta_data' ) ) {
			return;
		}

		if ( ! empty( $values[ self::SESSION_KEY ] ) ) {
			// A leading underscore marks the meta as hidden in the admin UI.
			$item->add_meta_data( '_' . self::SESSION_KEY, sanitize_text_field( (string) $values[ self::SESSION_KEY ] ), true );
		}
	}

	/**
	 * Handle add-to-cart events.
	 *
	 * @param string $cart_item_key Cart item key.
	 * @param int    $product_id    Product ID.
	 * @param int    $quantity      Quantity added.
	 * @param int    $variation_id  Variation ID.
	 * @param mixed  $variation     Variation attributes.
	 * @param array  $cart_item     Cart item data.
	 */
	public function on_add_to_cart( $cart_item_key = '', $product_id = 0, $quantity = 1, $variation_id = 0, $variation = array(), $cart_item = array() ): void {
		$data = array(
			'product_id'   => (int) $product_id,
			'variation_id' => (int) $variation_id,
			'quantity'     => max( 1, (int) $quantity ),
			'cart'         => self::get_cart_summary(),
		);

		$this->send_event( 'add_to_cart', $data );
	}

	/**
	 * Handle checkout order creation events (anonymised).
	 *
	 * @param \WC_Order $order Newly created order.
	 */
	public function on_order_created( $order ): void {
		if ( ! is_object( $order ) || ! method_exists( $order, 'get_id' ) ) {
			return;
		}

		// Intentionally omitted: names, emails, billing/shipping addresses, IP,
		// payment details, coupons containing PII.
		$data = array(
			'order_id'   => (int) $order->get_id(),
			'status'     => (string) $order->get_status(),
			'currency'   => (string) $order->get_currency(),
			'total'      => (string) $order->get_total(),
			'item_count' => (int) $order->get_item_count(),
			'products'   => self::get_order_products( $order ),
		);

		$this->send_event( 'order_created', $data );
	}

	/**
	 * Normalised, PII-free snapshot of the current cart.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_cart_summary(): array {
		if ( ! self::is_available() || null === WC()->cart ) {
			return array( 'items' => array(), 'count' => 0, 'total' => '0' );
		}

		$cart  = WC()->cart;
		$items = array();

		foreach ( (array) $cart->get_cart() as $cart_item ) {
			$product = $cart_item['data'] ?? null;
			if ( ! is_object( $product ) ) {
				continue;
			}

			$items[] = array(
				'product_id' => (int) ( $cart_item['product_id'] ?? 0 ),
				'name'       => wp_strip_all_tags( $product->get_name() ),
				'quantity'   => (int) ( $cart_item['quantity'] ?? 1 ),
				'line_total' => (string) ( $cart_item['line_total'] ?? '0' ),
			);
		}

		return array(
			'items' => $items,
			'count' => (int) $cart->get_cart_contents_count(),
			'total' => (string) $cart->get_cart_contents_total(),
		);
	}

	/**
	 * Normalised products purchased in an order (catalog data only).
	 *
	 * @param \WC_Order $order WooCommerce order.
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_order_products( $order ): array {
		if ( ! is_object( $order ) || ! method_exists( $order, 'get_items' ) ) {
			return array();
		}

		$products = array();
		foreach ( (array) $order->get_items( 'line_item' ) as $item ) {
			if ( ! method_exists( $item, 'get_product' ) ) {
				continue;
			}
			$product = $item->get_product();
			if ( ! is_object( $product ) ) {
				continue;
			}
			$normalized            = self::normalize_product( $product );
			$normalized['quantity'] = (int) $item->get_quantity();
			$products[]             = $normalized;
		}

		return $products;
	}

	/**
	 * Fetch recent published products normalised for the widget.
	 *
	 * @param int $limit Maximum products to return (1–50).
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_products_for_widget( int $limit = 8 ): array {
		if ( ! self::is_available() ) {
			return array();
		}

		$limit = max( 1, min( 50, $limit ) );
		$products = wc_get_products(
			array(
				'status'  => 'publish',
				'limit'   => $limit,
				'orderby' => 'date',
				'order'   => 'DESC',
			)
		);

		return self::normalize_products( (array) $products );
	}

	/**
	 * Normalise a list of WooCommerce product objects.
	 *
	 * @param array<int, mixed> $products Product objects.
	 * @return array<int, array<string, mixed>>
	 */
	public static function normalize_products( array $products ): array {
		$normalized = array();

		foreach ( $products as $product ) {
			if ( ! is_object( $product ) || ! method_exists( $product, 'get_id' ) ) {
				continue;
			}
			$normalized[] = self::normalize_product( $product );
		}

		return $normalized;
	}

	/**
	 * Convert one WC_Product into a flat, JSON-safe array.
	 *
	 * @param \WC_Product $product WooCommerce product.
	 * @return array<string, mixed>
	 */
	public static function normalize_product( $product ): array {
		$id         = (int) $product->get_id();
		$categories = array();

		if ( method_exists( $product, 'get_category_ids' ) ) {
			$term_ids = $product->get_category_ids();
			if ( is_array( $term_ids ) ) {
				foreach ( $term_ids as $term_id ) {
					$term = get_term( (int) $term_id, 'product_cat' );
					if ( $term && ! is_wp_error( $term ) ) {
						$categories[] = $term->name;
					}
				}
			}
		}

		$image_id  = method_exists( $product, 'get_image_id' ) ? (int) $product->get_image_id() : 0;
		$image_url = $image_id > 0 ? (string) wp_get_attachment_image_url( $image_id, 'medium' ) : '';

		return array(
			'id'            => $id,
			'name'          => wp_strip_all_tags( (string) $product->get_name() ),
			'sku'           => method_exists( $product, 'get_sku' ) ? (string) $product->get_sku() : '',
			'type'          => method_exists( $product, 'get_type' ) ? (string) $product->get_type() : 'simple',
			'permalink'     => get_permalink( $id ) ?: '',
			'price'         => method_exists( $product, 'get_price' ) ? (string) $product->get_price() : '',
			'regular_price' => method_exists( $product, 'get_regular_price' ) ? (string) $product->get_regular_price() : '',
			'sale_price'    => method_exists( $product, 'get_sale_price' ) ? (string) $product->get_sale_price() : '',
			'currency'      => function_exists( 'get_woocommerce_currency' ) ? get_woocommerce_currency() : 'USD',
			'stock_status'  => method_exists( $product, 'get_stock_status' ) ? (string) $product->get_stock_status() : 'instock',
			'in_stock'      => method_exists( $product, 'is_in_stock' ) ? (bool) $product->is_in_stock() : true,
			'categories'    => $categories,
			'image_url'     => '' !== $image_url ? esc_url_raw( $image_url ) : '',
			'description'   => method_exists( $product, 'get_short_description' ) ? wp_strip_all_tags( (string) $product->get_short_description() ) : '',
		);
	}

	/**
	 * POST one anonymised event to the Mira integration endpoint.
	 *
	 * @param string              $event Event name.
	 * @param array<string, mixed> $data  Event payload.
	 */
	private function send_event( string $event, array $data ): void {
		$tenant = (string) Mira_Settings::get( 'tenant_id', '' );
		$key    = (string) Mira_Settings::get( 'api_key', '' );

		// Without a tenant + key, server-to-server events cannot be authenticated.
		if ( '' === $tenant || '' === $key ) {
			return;
		}

		$payload = array(
			'event'     => $event,
			'tenant_id' => $tenant,
			'session_id'=> self::get_session_id(),
			'timestamp' => gmdate( 'c' ),
			'source'    => 'wordpress',
			'data'      => $data,
		);

		/** @var array<string, mixed> $payload */
		$payload = apply_filters( 'mira_woocommerce_event_payload', $payload, $event, $data );
		if ( ! is_array( $payload ) ) {
			return;
		}

		$endpoint = trailingslashit( Mira_Settings::get_api_url() ) . 'api/integrations/woocommerce/events';
		/** @var string $endpoint */
		$endpoint = apply_filters( 'mira_woocommerce_events_url', $endpoint );
		if ( ! is_string( $endpoint ) || '' === $endpoint ) {
			return;
		}

		/** @var bool $blocking */
		$blocking = apply_filters( 'mira_woocommerce_event_blocking', false );

		$response = wp_remote_post(
			$endpoint,
			array(
				'method'    => 'POST',
				'timeout'   => 5,
				'blocking'  => (bool) $blocking,
				'headers'   => array(
					'Content-Type'  => 'application/json',
					'Accept'        => 'application/json',
					'Authorization' => 'Bearer ' . $key,
					'X-Mira-Tenant' => $tenant,
					'User-Agent'    => 'Mira-WooCommerce/' . MIRA_PLUGIN_VERSION,
				),
				'body'      => wp_json_encode( $payload ),
			)
		);

		if ( (bool) $blocking && is_wp_error( $response ) && defined( 'WP_DEBUG' ) && WP_DEBUG ) {
			error_log( 'Mira event delivery failed: ' . $response->get_error_message() ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
		}
	}
}
