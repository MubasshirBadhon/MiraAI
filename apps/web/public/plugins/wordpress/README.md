# Mira — WordPress / WooCommerce plugin

Production plugin that embeds the [Mira](https://mira.app) AI shopping companion in a WordPress storefront, connects WooCommerce commerce events, and exposes a small REST API for catalog syncing.

## Requirements

- WordPress 6.0+
- PHP 8.1+
- WooCommerce (optional; required for product sync and cart/order events)
- A Mira tenant and a server-side API key

## Install

1. Copy this directory to `wp-content/plugins/mira-ai-shopping-companion` (the folder name is arbitrary; the plugin file is `mira-ai-shopping-companion.php`).
2. In WP Admin, go to **Plugins → Installed Plugins** and activate **Mira – AI Shopping Companion**.
3. Open **Settings → Mira** (a Settings link is also available on the Plugins page).
4. Enter:
   - **Tenant ID** — from the Mira dashboard → Settings → Store connections.
   - **API URL** — `https://api.mira.app` by default; change only for a self-hosted API.
   - **API key** — server-side key used to sign event POSTs.
5. Configure appearance (avatar, color, theme, position, auto-minimize, consent mode) and save.

Activation writes safe defaults to the `mira_settings` option; deactivation preserves them.

## Embedding the widget

By default, when the widget is enabled and a tenant ID is set, the plugin enqueues:

```html
<script>window.MIRA_TENANT_ID="YOUR_TENANT_ID";window.MIRA_API_URL="https://api.mira.app";</script>
<script async src="https://api.mira.app/mira-widget.js"></script>
```

The globals are injected with `wp_add_inline_script( 'mira-widget', ..., 'before' )` and the bundle is queued through `wp_enqueue_script` (in the footer). `window.MIRA_CONFIG` carries the widget-native settings (tenant, apiBase, storeUrl, avatar, primaryColor, position, autoMinimize, requireConsent); `window.MIRA_WIDGET_CONFIG` adds WordPress-only extras (theme, consent mode) and the anonymous WooCommerce session id. The API key is never sent to the browser.

### One-line embed alternative

If you prefer to bypass the plugin's automatic embed (e.g. in a custom theme), paste this into your footer template:

```html
<script>window.MIRA_TENANT_ID="YOUR_TENANT_ID";window.MIRA_API_URL="https://api.mira.app";</script><script async src="https://api.mira.app/mira-widget.js"></script>
```

Keep "Widget enabled" off in plugin settings to avoid loading the script twice.

### Shortcode

`[mira_chat]` renders a mount point with `data-mira-*` attributes. Optional attributes:

```
[mira_chat id="my-mira" class="product-page" label="Ask Mira about this product"]
```

Useful when you want Mira only on selected pages: disable the automatic embed, then place the shortcode in your content or a block.

### No-JS fallback

A small **Ask Mira** link is emitted inside `<noscript>` in the footer (and inside the shortcode container). Override its destination with:

```php
add_filter( 'mira_fallback_url', fn() => 'https://support.example.com/chat' );
```

## WooCommerce integration

- `woocommerce_add_to_cart` → POST `add_to_cart` with product/variation ids, quantity and an anonymised cart snapshot.
- `woocommerce_checkout_order_created` → POST `order_created` with status, currency, total, item count and purchased catalog data.
- Endpoint: `{API_URL}/api/integrations/woocommerce/events`, `POST` JSON with `Authorization: Bearer {API key}` and `X-Mira-Tenant`.
- Requests are non-blocking by default (5s timeout). Make them blocking with `add_filter( 'mira_woocommerce_event_blocking', '__return_true' );`.
- `mira_session_id` (a `wp_generate_uuid4()` value) is stored in the WooCommerce session, attached to cart items, and copied to order line items as hidden `_mira_session_id` meta. It is not displayed to shoppers by default; enable with `add_filter( 'mira_show_session_in_cart', '__return_true' );`.

No personally identifiable information is transmitted. Use `mira_woocommerce_event_payload` to inspect or extend the outgoing event.

## REST API

| Route | Method | Permission | Description |
| --- | --- | --- | --- |
| `/wp-json/mira/v1/products` | GET | `manage_options` | Normalised published products. Params: `per_page` (1–100), `page`, `search`, `category`. |
| `/wp-json/mira/v1/status` | GET | `manage_options` | Plugin version, widget/tenant/key flags, WooCommerce status. |

If an `X-WP-Nonce` header is present it is verified against the `wp_rest` action. Set `add_filter( 'mira_rest_require_nonce', '__return_true' );` to require it for all requests (recommended when authenticating with application passwords).

Example:

```bash
curl -u admin:APPLICATION_PASSWORD \
  'https://store.example.com/wp-json/mira/v1/products?per_page=25&page=1'
```

## Useful filters

| Filter | Purpose |
| --- | --- |
| `mira_widget_config` | Modify the config object passed to the widget. |
| `mira_embed_should_load` | Override the auto-embed decision. |
| `mira_fallback_url` | Change the no-JS fallback URL. |
| `mira_woocommerce_event_payload` | Inspect/change an outbound event. |
| `mira_woocommerce_events_url` | Point events at a different endpoint. |
| `mira_woocommerce_event_blocking` | Make event POSTs blocking. |
| `mira_show_session_in_cart` | Display the session id in the cart. |
| `mira_rest_require_nonce` | Require `X-WP-Nonce` on REST calls. |
| `mira_rest_status` | Extend the status response. |
| `mira_initialized` | Action fired after all components boot. |

## Troubleshooting

**Widget does not appear.** Confirm a Tenant ID is saved, "Widget enabled" is checked, and you are on the front end (the plugin skips wp-admin). Check the browser console for a blocked request to `{API_URL}/mira-widget.js`, then inspect the `mira_embed_should_load` filter.

**Events are not received.** Both Tenant ID and API key must be set; events are silently skipped otherwise. Temporarily enable blocking mode and `WP_DEBUG` to log delivery errors, or call `/wp-json/mira/v1/status` to verify configuration flags.

**REST 401/403.** The request must be made by a logged-in user with `manage_options`. When requiring nonces, include a valid `X-WP-Nonce: <wp_rest nonce>` header.

**Translations.** Place `mira-ai-shopping-companion-<locale>.mo` files in `languages/`. The text domain is loaded on `plugins_loaded`.

## Development notes

The plugin is plain PHP 8.1+ with no build step. Each class lives in `includes/` and is guarded against direct access via `ABSPATH`. Keep the API key server-side, and re-run the settings sanitizer when adding new fields.
