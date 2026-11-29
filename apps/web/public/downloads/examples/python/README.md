# Mira widget in Python

[`mira_widget.py`](./mira_widget.py) builds the embed snippet with the Python standard library only. [`flask_example.py`](./flask_example.py) is a complete two-route Flask storefront that injects it for a logged-in shopper.

## Flask

```bash
pip install flask
MIRA_TENANT_ID=YOUR_TENANT_ID MIRA_API_URL=https://api.mira.app python flask_example.py
# open http://localhost:5000
```

```python
from flask import render_template_string
from markupsafe import Markup
from mira_widget import widget_snippet

@app.get("/")
def index():
    html = widget_snippet(
        "YOUR_TENANT_ID",
        "https://api.mira.app",
        customer_id=session.get("user_id"),  # opaque id, None for guests
        config={"position": "bottom-right", "primaryColor": "#7C5CFC",
                "avatar": "🤖", "autoMinimize": True, "voice": False},
    )
    return render_template_string("...{{ widget }}...", widget=Markup(html))
```

Marking the result as `Markup` (or using `{{ widget|safe }}` in a template file) is required: Jinja autoescapes plain strings, which would turn the snippet into visible text. The helper itself already escapes every value it interpolates:

- HTML attributes via `html.escape(..., quote=True)`;
- inline JavaScript via `json.dumps` with `<`, `>`, `&`, U+2028 and U+2029 escaped, so a config value cannot terminate the `<script>` element.

## API

| Function | Description |
| --- | --- |
| `widget_snippet(tenant_id, api_url=..., customer_id=None, config=None)` | Returns the safe HTML string: globals, `${api_url}/mira-widget.js` script, and a `<noscript>` fallback. Returns an HTML comment if `tenant_id` is empty. |
| `script_url(api_url=...)` | `${api_url}/mira-widget.js`. |
| `mira_widget_snippet` | Alias of `widget_snippet`. |

`config` accepts the widget-native keys `tenantId`, `apiBase`, `storeUrl`, `customerId`, `name`, `avatar`, `primaryColor`, `greeting`, `position`, `autoMinimize`, `requireConsent`, `currency` and the forward-compatible `voice`. They are published on `window.MIRA_CONFIG`; appearance keys are also emitted as `data-*` attributes for older widget builds.

## Django equivalent

```python
from django.shortcuts import render
from mira_widget import widget_snippet

def storefront(request):
    customer_id = request.user.id if request.user.is_authenticated else None
    return render(request, "store.html", {
        "product": product,
        "mira_widget": widget_snippet("YOUR_TENANT_ID", "https://api.mira.app", customer_id),
    })
```

```django
<!-- store.html: mark_safe avoids double-escaping the already-safe snippet -->
{{ mira_widget|safe }}
```

`django.utils.safestring.mark_safe(mira_widget)` is the equivalent when building HTML in Python. Keep the tenant API key in Django settings/server-side views only.

## FastAPI equivalent

```python
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from mira_widget import widget_snippet

app = FastAPI()

@app.get("/", response_class=HTMLResponse)
def index(request: Request):
    customer_id = request.session.get("user_id")  # when SessionMiddleware is enabled
    widget = widget_snippet("YOUR_TENANT_ID", "https://api.mira.app", customer_id)
    return HTMLResponse(f"<!doctype html><html><body>...{widget}</body></html>")
```

With `Jinja2Templates`, pass `widget` into the context and render it with `|safe`, exactly like Flask. Both frameworks need the same two operational settings:

- `customer_id` must be an opaque, stable auth id — never an email, token or secret. Omit it for anonymous visitors.
- On the Mira server, list your storefront origin in `WIDGET_ALLOWED_ORIGINS` (e.g. `https://shop.example.com`), or widget chat calls will be blocked by CORS. The tenant API key (`mira_sk_…`) never goes into the browser snippet.

For the free Render deployment both public URLs are `https://mira.imagiverseit.com`, so the script is served from `https://mira.imagiverseit.com/mira-widget.js`. See [`../../RENDER_FREE.md`](../../RENDER_FREE.md).
