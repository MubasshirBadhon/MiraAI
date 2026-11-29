# Mira

**The world's most persuasive AI shopping companion.**

Mira is a floating, memory-enabled sales agent that lives on any e-commerce site. Instead of dumping product grids, it recommends **one product at a time** — the highest-priced item that still fits the shopper's budget — using grounded social proof, scarcity, future pacing and loss aversion. Then it adds the item to the cart and sends the shopper to checkout.

This repository is a production-oriented Bun monorepo with a Next.js 15 dashboard, a zero-dependency Shadow DOM widget, a switchable LLM layer, PostgreSQL/Prisma multi-tenancy, connectors, and a WordPress plugin.

---

## Contents

| Path | What it is |
| --- | --- |
| `apps/web` | Next.js 15 App Router SaaS dashboard + marketing site, all API routes |
| `apps/widget` | Pure TypeScript → IIFE Shadow DOM widget (`mira-widget.js`) |
| `packages/database` | Prisma schema, tenant-scoped client, seed data |
| `packages/ai` | Psychological sales engine, prompts, provider abstraction, preference memory |
| `packages/connectors` | WooCommerce REST, CSV and JSON catalogue importers |
| `plugins/wordpress` | WordPress plugin with WooCommerce hooks, settings page, REST endpoints |
| `docker` | Multi-stage Dockerfile + Compose stack |
| `render.yaml` | Render blueprint |
| `DEPLOYMENT.md` | Full deployment and operations guide |

---

## Quick start

Requirements: **Bun ≥ 1.1**, **PostgreSQL 16+** (or Docker), optionally a **Groq API key** from <https://console.groq.com>.

```bash
cp .env.example .env
bun install
bun run db:generate
bun run db:push          # or: bun run db:migrate (once migrations exist)
bun run db:seed
bun run dev              # http://localhost:3000
```

Without a Groq key the app still works: `packages/ai` falls back to a deterministic rule-based engine, so every dashboard and widget flow is testable offline. Add `GROQ_API_KEY` to `.env` (and set `LLM_PROVIDER=groq`) to enable the full LLM experience.

Open <http://localhost:3000/dashboard>. With no Clerk keys configured, you'll land in the seeded `demo` workspace automatically.

### Build & verify

```bash
bun run typecheck
bun run widget:build     # → apps/widget/dist/mira-widget.js
bun run assets:sync      # copies widget + plugin docs into apps/web/public
bun run build
bun run start
```

---

## The product, end to end

1. A merchant signs up and gets a **tenant id** and a one-time **API key** (`mira_sk_…`).
2. They connect WooCommerce, or paste CSV/JSON product data. Products are normalised and stored against their tenant.
3. They paste one script tag on their store. The widget renders in a Shadow DOM, so no theme CSS can break it.
4. A shopper opens Mira. With consent, their preferences and budget persist across visits; logged-in shoppers get long-term memory.
5. For each message, the sales engine:
   - pre-filters active products to those **within the remaining budget**,
   - sorts **highest price first**,
   - asks the configured LLM for exactly **one** recommendation with **one** persuasion technique,
   - validates the response (no invented products, no above-budget picks) and falls back deterministically on any failure.
6. The widget renders a product card, a live budget bar and an **Add to cart** action. It auto-minimizes after replies so the shopper sees the store again.

---

## Multi-tenant isolation

Isolation is enforced at the data layer, not just in UI code:

- Every tenant-owned table has a `tenantId` and cascades from `Tenant`.
- All application queries go through `tenantDb(tenantId)` from `@mira/database/tenant`. A Prisma query extension injects `where.tenantId` / `data.tenantId` and **overrides** any client-supplied value, so cross-tenant reads and writes are impossible through that client.
- Widget requests identify the store by public tenant id; mutations that matter (cart, chat, consent) are always resolved through that id.
- API keys are stored as SHA-256 hashes and compared in constant time.
- WooCommerce webhook events must present the tenant API key.

---

## Embed

```html
<script>
  window.MIRA_TENANT_ID = "YOUR_TENANT_ID";
  window.MIRA_API_URL = "https://api.mira.app";
  // Optional: window.MIRA_CUSTOMER_ID = "cus_123"; // enables long-term memory
</script>
<script async src="https://api.mira.app/mira-widget.js"></script>
```

Everything can also be configured with `data-*` attributes on the script tag (`data-tenant`, `data-api`, `data-color`, `data-avatar`, `data-name`, `data-position`, `data-auto-minimize`, `data-consent`, `data-voice`). See `apps/widget/dist/embed.html` after a widget build.

Shoppers can attach a photo in the chat, and merchants can opt into **voice input** (`data-voice="true"` or the Voice toggle in Settings). Voice uses the shopper's own browser Web Speech API — no audio is uploaded and no server API key is required. Ready-to-paste integrations for **WordPress, Next.js, PHP and Python** live in [`examples/`](./examples/README.md).

---

## API surface

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness probe |
| `GET` | `/api/widget/config?tenantId=…` | Public widget branding/config |
| `POST` | `/api/widget/chat` | Run one sales turn (tenant-scoped) |
| `POST` | `/api/widget/cart` | Add product to Mira cart |
| `POST` | `/api/widget/cart/checkout` | Resolve checkout URL |
| `POST` | `/api/widget/consent` | Record memory consent |
| `GET/POST` | `/api/products` | List / import products |
| `GET/POST` | `/api/connections` | Store connections |
| `POST` | `/api/tenants` | Create workspace + API key |
| `PATCH` | `/api/settings` | Update branding/settings |
| `POST` | `/api/integrations/woocommerce/events` | Plugin cart/order webhook |

All `/api/widget/*` routes send CORS headers governed by `WIDGET_ALLOWED_ORIGINS`.

---

## LLM providers

`LLM_PROVIDER` selects one of: `groq` (default, free tier), `openai`, `openrouter`, `anthropic`, or `deterministic`. Only the relevant API key needs to be set. The Groq default model is `llama-3.3-70b-versatile` and responses are requested in JSON mode. Any malformed or policy-violating response is rejected by the engine's validator before it reaches a shopper.

---

## Environment variables

See [`ENVIRONMENT.md`](./ENVIRONMENT.md) for the exact copy/paste values for your Render service and custom domain, and [`DATABASE_CONNECTION.md`](./DATABASE_CONNECTION.md) for connecting Render PostgreSQL. The important ones:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `GROQ_API_KEY` | Groq free-tier key |
| `LLM_PROVIDER` | Provider switch |
| `NEXT_PUBLIC_APP_URL` / `NEXT_PUBLIC_API_URL` | Public URLs used in embeds and redirects |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk auth; leave blank for demo mode |
| `WIDGET_ALLOWED_ORIGINS` | Comma-separated embed origins (`*` for dev) |

---

## Deployment

Docker Compose and Render are both ready. `render.yaml` uses the paid Docker runtime; for a **Render Free** web service use [`render.free.yaml`](./render.free.yaml) and follow [`RENDER_FREE.md`](./RENDER_FREE.md) (includes the values for `https://mira.imagiverseit.com`). See `DEPLOYMENT.md` for the complete guide, including migrations, WordPress plugin installation, environment reference, and a production hardening checklist.

```bash
# Docker
cp .env.example .env
docker compose -f docker/docker-compose.yml up -d --build
```

---

## Design principles

- **One product, always.** No decision paralysis.
- **Highest affordable price.** Value-led, not bargain-led.
- **Honest persuasion.** Every claim traces to real catalogue data; low-stock claims require actual stock data.
- **Graceful degradation.** No API key, malformed LLM output, or network errors still produce a useful reply.
- **Hard isolation.** A store can never see another store's data.

MIT licensed. Built with care for merchants and shoppers alike.
