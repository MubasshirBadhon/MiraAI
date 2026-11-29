<?php
/**
 * Mira settings screen and option accessors.
 *
 * @package Mira
 */

declare( strict_types=1 );

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Final class Mira_Settings
 *
 * Owns the single `mira_settings` option, registers the Settings → Mira page,
 * sanitises every field, and provides static accessors used by the other
 * components so that no component has to reach into raw option storage.
 */
final class Mira_Settings {

	/** Option name stored in wp_options. */
	public const OPTION_KEY = 'mira_settings';

	/** Capability required to view/change settings and call the REST API. */
	public const CAPABILITY = 'manage_options';

	/** Settings page menu slug. */
	public const PAGE_SLUG = 'mira';

	/** Allowed theme values. */
	public const THEMES = array( 'light', 'dark' );

	/** Allowed widget positions. */
	public const POSITIONS = array( 'bottom-right', 'bottom-left' );

	/** Allowed consent modes. */
	public const CONSENT_MODES = array( 'none', 'opt-in', 'opt-out' );

	/** @var array<string, mixed> Field definitions for the settings page. */
	private array $fields = array();

	/**
	 * Register admin hooks.
	 */
	public function __construct() {
		$this->fields = array(
			'tenant_id'     => array( 'label' => 'Tenant ID', 'type' => 'text' ),
			'api_url'       => array( 'label' => 'API URL', 'type' => 'url' ),
			'api_key'       => array( 'label' => 'API Key', 'type' => 'password' ),
			'widget_enabled'=> array( 'label' => 'Widget enabled', 'type' => 'checkbox' ),
			'avatar_url'    => array( 'label' => 'Avatar URL', 'type' => 'url' ),
			'primary_color' => array( 'label' => 'Primary color', 'type' => 'color' ),
			'theme'         => array( 'label' => 'Theme', 'type' => 'select', 'options' => self::THEMES ),
			'position'      => array( 'label' => 'Position', 'type' => 'select', 'options' => self::POSITIONS ),
			'auto_minimize' => array( 'label' => 'Auto-minimize', 'type' => 'checkbox' ),
			'consent_mode'  => array( 'label' => 'Consent mode', 'type' => 'select', 'options' => self::CONSENT_MODES ),
		);

		add_action( 'admin_menu', array( $this, 'add_settings_page' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
		add_filter( 'plugin_action_links_' . MIRA_PLUGIN_BASENAME, array( $this, 'add_settings_link' ) );
	}

	/**
	 * Default configuration. Applied on activation and merged on every read so
	 * that upgrading the plugin never yields undefined array keys.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_defaults(): array {
		return array(
			'tenant_id'      => '',
			'api_url'        => MIRA_DEFAULT_API_URL,
			'api_key'        => '',
			'widget_enabled' => 1,
			'avatar_url'     => '',
			'primary_color'  => '#111827',
			'theme'          => 'light',
			'position'       => 'bottom-right',
			'auto_minimize'  => 1,
			'consent_mode'   => 'none',
		);
	}

	/**
	 * Read the full settings array with defaults applied.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_settings(): array {
		$stored = get_option( self::OPTION_KEY, array() );

		return wp_parse_args( is_array( $stored ) ? $stored : array(), self::get_defaults() );
	}

	/**
	 * Read one setting.
	 *
	 * @param string $key     Setting key.
	 * @param mixed  $default Fallback when the key is absent.
	 * @return mixed
	 */
	public static function get( string $key, $default = null ) {
		$settings = self::get_settings();

		return array_key_exists( $key, $settings ) ? $settings[ $key ] : $default;
	}

	/**
	 * Sanitised, slash-free API base URL (no trailing slash).
	 */
	public static function get_api_url(): string {
		$url = self::get( 'api_url', MIRA_DEFAULT_API_URL );
		$url = is_string( $url ) ? untrailingslashit( esc_url_raw( $url ) ) : MIRA_DEFAULT_API_URL;

		return '' !== $url ? $url : MIRA_DEFAULT_API_URL;
	}

	/**
	 * Add the settings page under Settings → Mira.
	 */
	public function add_settings_page(): void {
		add_options_page(
			__( 'Mira', MIRA_TEXT_DOMAIN ),
			__( 'Mira', MIRA_TEXT_DOMAIN ),
			self::CAPABILITY,
			self::PAGE_SLUG,
			array( $this, 'render_settings_page' )
		);
	}

	/**
	 * Add a "Settings" shortcut on the Plugins screen.
	 *
	 * @param array<string, string> $links Existing action links.
	 * @return array<string, string>
	 */
	public function add_settings_link( array $links ): array {
		$url    = admin_url( 'options-general.php?page=' . self::PAGE_SLUG );
		$links[] = '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Settings', MIRA_TEXT_DOMAIN ) . '</a>';

		return $links;
	}

	/**
	 * Register the setting, section, and fields with the Settings API.
	 */
	public function register_settings(): void {
		register_setting(
			'mira_settings_group',
			self::OPTION_KEY,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( $this, 'sanitize_settings' ),
				'show_in_rest'      => false,
			)
		);

		add_settings_section(
			'mira_general_section',
			__( 'Connection', MIRA_TEXT_DOMAIN ),
			static function (): void {
				echo '<p class="description">' . esc_html__( 'Connect this store to your Mira dashboard. The widget script is loaded from your API URL.', MIRA_TEXT_DOMAIN ) . '</p>';
			},
			self::PAGE_SLUG
		);

		foreach ( $this->fields as $key => $field ) {
			add_settings_field(
				'mira_' . $key,
				$field['label'],
				array( $this, 'render_field' ),
				self::PAGE_SLUG,
				'mira_general_section',
				array(
					'key'   => $key,
					'field' => $field,
				)
			);
		}
	}

	/**
	 * Sanitise the complete options array.
	 *
	 * @param mixed $input Raw $_POST value from the Settings API.
	 * @return array<string, mixed>
	 */
	public function sanitize_settings( $input ): array {
		$current = self::get_settings();
		$raw     = is_array( $input ) ? $input : array();

		$clean = array(
			'tenant_id'      => isset( $raw['tenant_id'] ) ? self::clean_text( $raw['tenant_id'] ) : $current['tenant_id'],
			'api_url'        => $current['api_url'],
			'api_key'        => isset( $raw['api_key'] ) ? self::clean_text( $raw['api_key'] ) : $current['api_key'],
			'widget_enabled' => isset( $raw['widget_enabled'] ) ? (int) rest_sanitize_boolean( $raw['widget_enabled'] ) : 0,
			'avatar_url'     => isset( $raw['avatar_url'] ) ? esc_url_raw( self::clean_text( $raw['avatar_url'] ) ) : '',
			'primary_color'  => isset( $raw['primary_color'] ) ? sanitize_hex_color( self::clean_text( $raw['primary_color'] ) ) : $current['primary_color'],
			'theme'          => $current['theme'],
			'position'       => $current['position'],
			'auto_minimize'  => isset( $raw['auto_minimize'] ) ? (int) rest_sanitize_boolean( $raw['auto_minimize'] ) : 0,
			'consent_mode'   => $current['consent_mode'],
		);

		// API URL: only http(s) is accepted; empty input falls back to default.
		if ( isset( $raw['api_url'] ) ) {
			$url = esc_url_raw( self::clean_text( $raw['api_url'] ) );
			if ( '' !== $url && in_array( wp_parse_url( $url, PHP_URL_SCHEME ), array( 'http', 'https' ), true ) ) {
				$clean['api_url'] = untrailingslashit( $url );
			}
		}

		// Enumerated values: invalid submissions are ignored, not stored.
		if ( isset( $raw['theme'] ) && in_array( $raw['theme'], self::THEMES, true ) ) {
			$clean['theme'] = sanitize_key( $raw['theme'] );
		}
		if ( isset( $raw['position'] ) && in_array( $raw['position'], self::POSITIONS, true ) ) {
			$clean['position'] = sanitize_key( $raw['position'] );
		}
		if ( isset( $raw['consent_mode'] ) && in_array( $raw['consent_mode'], self::CONSENT_MODES, true ) ) {
			$clean['consent_mode'] = sanitize_key( $raw['consent_mode'] );
		}

		// An empty color means "use the default" rather than an invalid CSS value.
		if ( empty( $clean['primary_color'] ) ) {
			$clean['primary_color'] = self::get_defaults()['primary_color'];
		}

		return $clean;
	}

	/**
	 * Render a single settings field.
	 *
	 * @param array<string, mixed> $args Field arguments supplied by add_settings_field().
	 */
	public function render_field( array $args ): void {
		$key   = (string) $args['key'];
		$field = (array) $args['field'];
		$value = self::get( $key, '' );
		$name  = self::OPTION_KEY . '[' . $key . ']';
		$id    = 'mira_' . $key;

		switch ( $field['type'] ) {
			case 'checkbox':
				// Hidden input guarantees a 0 is submitted when the box is unticked.
				echo '<input type="hidden" name="' . esc_attr( $name ) . '" value="0" />';
				echo '<label><input type="checkbox" id="' . esc_attr( $id ) . '" name="' . esc_attr( $name ) . '" value="1" ' . checked( 1, (int) $value, false ) . ' /> ' . esc_html__( 'Enabled', MIRA_TEXT_DOMAIN ) . '</label>';
				break;

			case 'select':
				echo '<select id="' . esc_attr( $id ) . '" name="' . esc_attr( $name ) . '">';
				foreach ( (array) $field['options'] as $option ) {
					echo '<option value="' . esc_attr( $option ) . '" ' . selected( (string) $value, (string) $option, false ) . '>' . esc_html( ucfirst( str_replace( '-', ' ', $option ) ) ) . '</option>';
				}
				echo '</select>';
				break;

			case 'color':
				echo '<input type="color" id="' . esc_attr( $id ) . '" name="' . esc_attr( $name ) . '" value="' . esc_attr( (string) $value ) . '" />';
				break;

			case 'password':
				echo '<input type="password" id="' . esc_attr( $id ) . '" name="' . esc_attr( $name ) . '" value="' . esc_attr( (string) $value ) . '" class="regular-text" autocomplete="off" />';
				break;

			case 'url':
			case 'text':
			default:
				echo '<input type="' . ( 'url' === $field['type'] ? 'url' : 'text' ) . '" id="' . esc_attr( $id ) . '" name="' . esc_attr( $name ) . '" value="' . esc_attr( (string) $value ) . '" class="regular-text" autocomplete="off" />';
				break;
		}

		$help = $this->get_field_help( $key );
		if ( '' !== $help ) {
			echo '<p class="description">' . wp_kses_post( $help ) . '</p>';
		}
	}

	/**
	 * Safely convert a potentially malformed form value into a clean string.
	 *
	 * @param mixed $value Raw submitted value.
	 */
	private static function clean_text( $value ): string {
		if ( is_array( $value ) || is_object( $value ) ) {
			return '';
		}

		return sanitize_text_field( wp_unslash( (string) $value ) );
	}

	/**
	 * Per-field help text shown below each control.
	 */
	private function get_field_help( string $key ): string {
		$help = array(
			'tenant_id'      => __( 'Copy the Tenant ID from your Mira dashboard → Settings.', MIRA_TEXT_DOMAIN ),
			'api_url'        => sprintf( __( 'Base URL of the Mira SaaS API. Default: %s', MIRA_TEXT_DOMAIN ), '<code>' . esc_html( MIRA_DEFAULT_API_URL ) . '</code>' ),
			'api_key'        => __( 'Server-side key used to sign WooCommerce event requests. Never exposed to the browser.', MIRA_TEXT_DOMAIN ),
			'widget_enabled' => __( 'Automatically load the widget on the storefront.', MIRA_TEXT_DOMAIN ),
			'avatar_url'     => __( 'Optional absolute URL of the assistant avatar image.', MIRA_TEXT_DOMAIN ),
			'primary_color'  => __( 'Accent color used by the widget (hex value).', MIRA_TEXT_DOMAIN ),
			'theme'          => __( 'Light or dark widget appearance.', MIRA_TEXT_DOMAIN ),
			'position'       => __( 'Where the launcher sits on small screens.', MIRA_TEXT_DOMAIN ),
			'auto_minimize'  => __( 'Collapse the chat panel when the visitor navigates away.', MIRA_TEXT_DOMAIN ),
			'consent_mode'   => __( 'none: load immediately; opt-in: wait for consent; opt-out: load unless the visitor opts out.', MIRA_TEXT_DOMAIN ),
		);

		return $help[ $key ] ?? '';
	}

	/**
	 * Render the settings page markup.
	 */
	public function render_settings_page(): void {
		if ( ! current_user_can( self::CAPABILITY ) ) {
			wp_die( esc_html__( 'You are not allowed to change these settings.', MIRA_TEXT_DOMAIN ) );
		}
		?>
		<div class="wrap mira-settings-wrap">
			<h1><?php echo esc_html__( 'Mira — AI Shopping Companion', MIRA_TEXT_DOMAIN ); ?></h1>
			<p class="description"><?php echo esc_html__( 'Configure the on-site assistant and the server-to-server commerce events.', MIRA_TEXT_DOMAIN ); ?></p>
			<form action="options.php" method="post">
				<?php
				settings_fields( 'mira_settings_group' );
				do_settings_sections( self::PAGE_SLUG );
				submit_button();
				?>
			</form>
			<hr />
			<p class="description">
				<?php
				echo wp_kses_post(
					sprintf(
						/* translators: %s: shortcode */
						__( 'Need the widget on a specific page only? Use the %s shortcode in place of the automatic embed.', MIRA_TEXT_DOMAIN ),
						'<code>[mira_chat]</code>'
					)
				);
				?>
			</p>
		</div>
		<?php
	}

	/**
	 * Load the shared stylesheet on the settings page only.
	 *
	 * @param string $hook_suffix Current admin page hook suffix.
	 */
	public function enqueue_admin_assets( string $hook_suffix ): void {
		if ( 'settings_page_' . self::PAGE_SLUG !== $hook_suffix ) {
			return;
		}

		wp_enqueue_style(
			'mira-wp-admin',
			MIRA_PLUGIN_URL . 'assets/mira-wp.css',
			array(),
			MIRA_PLUGIN_VERSION
		);
	}
}
