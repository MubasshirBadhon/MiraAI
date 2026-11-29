# Mira widget in custom PHP

[`mira-widget.php`](./mira-widget.php) is a single, framework-agnostic file: no WordPress functions, no dependencies, PHP 7.1+ (`?string`, strict types). It renders the standard two-script embed and safely escapes every value.

## Quick start

```php
<?php
require __DIR__ . '/mira-widget.php';

$tenantId   = getenv('MIRA_TENANT_ID') ?: 'YOUR_TENANT_ID';
$apiUrl     = getenv('MIRA_API_URL') ?: 'https://api.mira.app';
$customerId = $_SESSION['user_id'] ?? null; // opaque id, or null for guests

echo mira_widget_snippet($tenantId, $apiUrl, $customerId, [
    'position'     => 'bottom-right',
    'primaryColor' => '#7C5CFC',
    'avatar'       => "🤖",
    'autoMinimize' => true,
    'voice'        => false,
]);
```

Place the `echo` just before `</body>` in your layout, after starting the session that provides `$_SESSION['user_id']`. The helper returns a string, so it also works with templating engines:

```php
$widgetHtml = MiraWidgetEmbed::render($tenantId, $apiUrl, $customerId);
```

## API

| Method | Description |
| --- | --- |
| `MiraWidgetEmbed::render($tenantId, $apiUrl, $customerId, $config)` | Full HTML snippet (globals + script + `<noscript>` fallback). Returns an HTML comment when `$tenantId` is empty. |
| `MiraWidgetEmbed::script_url($apiUrl)` | `${apiUrl}/mira-widget.js`. |
| `MiraWidgetEmbed::bootstrap_js($cfg)` | Just the inline `<script>` body assigning `window.MIRA_*` globals. |
| `mira_widget_snippet(...)` | Function shortcut with the same arguments as `render()`. |

`$config` accepts the widget-native keys `tenantId`, `apiBase`, `storeUrl`, `customerId`, `name`, `avatar`, `primaryColor`, `greeting`, `position`, `autoMinimize`, `requireConsent`, `currency`, plus the forward-compatible `voice`. Merged values are published on `window.MIRA_CONFIG`; the appearance keys are also emitted as `data-*` attributes on the script tag so older widget builds pick them up.

## Safety notes

- HTML attribute values are escaped with `htmlspecialchars(..., ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')`.
- JavaScript values are JSON-encoded with `JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT`, which prevents `</script>` break-outs. `wp_json_encode` is used only when it already exists; plain `json_encode` is the default.
- The tenant API key (`mira_sk_…`) is deliberately **not** part of the snippet. It belongs on your server, used for catalog sync / event webhooks only.
- `customerId` must be an opaque, stable session/user id — never an email, token or secret. Leave it `null` for anonymous shoppers.
- Set `WIDGET_ALLOWED_ORIGINS` on the Mira server to your storefront origin (e.g. `https://shop.example.com`), or browser chat requests will fail CORS even though the script loads.

## WordPress?

Use the maintained plugin in [`../../plugins/wordpress/`](../../plugins/wordpress/README.md) instead — it also handles WooCommerce events and the `[mira_chat]` shortcode. This helper is for custom PHP apps, Laravel/Cake/Yii views, or WordPress themes where you want full control over placement (it can be used there too, just avoid double-loading the widget script).

For the free Render deployment both public URLs are `https://mira.imagiverseit.com`, so the widget loads from `https://mira.imagiverseit.com/mira-widget.js`. See [`../../RENDER_FREE.md`](../../RENDER_FREE.md).
