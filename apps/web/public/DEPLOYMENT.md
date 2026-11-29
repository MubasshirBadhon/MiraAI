# Mira deployment guide

This repository is a Bun-workspace monorepo:

```
mira/
├── apps/web/                     # Next.js 15 App Router application
├── apps/widget/                  # pure-JS Shadow-DOM widget bundle
├── apps/worker/                  # optional background worker (add when needed)
├── packages/database/            # Prisma schema + client (`prisma/schema.prisma`)
├── packages/                     # shared packages (ai, connectors, ...)
├── docker/
│   ├── Dockerfile                # multi-stage Bun → Next standalone → slim runtime
│   ├── docker-compose.yml        # postgres + web + migrate + adminer
│   └── .dockerignore
├── plugins/wordpress/            # WP plugin + docs
├── render.yaml                   # Render Blueprint
└── DEPLOYMENT.md                 # this file
```

Assumptions (owned by other workstreams): `apps/web` emits Next.js standalone output (`output: 'standalone'`), the app exposes `GET /api/health`, the Prisma schema lives at `packages/database/prisma/schema.prisma` (root scripts `db:migrate` / `db:deploy` already wrap it), and an optional worker would live at `apps/worker/index.ts`.

---

## 1. Local development with Bun

Prerequisites: [Bun 1.4+](https://bun.sh), PostgreSQL 16 (or use Docker Compose below).

```bash
cd mira
bun install                       # uses bun.lock when present; otherwise resolves fresh
cp .env.example .env              # create from the example supplied with the repo
# edit .env: set DATABASE_URL, Clerk keys, GROQ_API_KEY, ...
bun run db:migrate               # create + apply local migrations (root script)
bun run --cwd apps/web dev        # http://localhost:3000
```

Useful commands:

```bash
bun run --cwd apps/web build      # production build
bun run --cwd apps/web start      # serve the production build
bunx prisma generate              # regenerate Prisma Client
bunx prisma studio                # inspect the database
```

If `.env.example` has not been added yet, create `.env` manually with the variables from the table below. `DATABASE_URL` for local Postgres is typically:

```
DATABASE_URL="postgresql://mira:mira@localhost:5432/mira"
```

---

## 2. Docker Compose

The compose file lives in `docker/` but its build context is the **repository root**, so run it from `mira/`:

```bash
cd mira
cp .env.example .env              # required: env_file points to mira/.env
docker compose -f docker/docker-compose.yml up --build -d
```

Services:

| Service | Purpose | Port |
| --- | --- | --- |
| `postgres` | PostgreSQL 16 with healthcheck and named volume `postgres_data` | 5432 (configurable via `POSTGRES_PORT`) |
| `web` | Next.js standalone image from `docker/Dockerfile` | 3000 (configurable via `PORT`) |
| `migrate` | One-shot Prisma migration deploy (profile `tools`) | — |
| `adminer` | Optional DB UI (profile `tools`) | 8080 (configurable via `ADMINER_PORT`) |

Run migrations and open Adminer:

```bash
docker compose -f docker/docker-compose.yml --profile tools run --rm migrate
docker compose -f docker/docker-compose.yml --profile tools up -d adminer
```

Notes:

- `web` waits for `postgres` to report healthy before starting.
- The image build accepts `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` as Docker build args if you need them baked into the client bundle; Compose passes them automatically when exported in your shell (add `args:` under `build:` if your Compose version does not forward them).
- `docker/.dockerignore` excludes `node_modules`, `.next`, `.git`, `.env`, `dist`, coverage and logs. Docker reads ignore files from the **build-context root**; if your root `.dockerignore` is missing, copy `docker/.dockerignore` to `mira/.dockerignore` before building to keep secrets out of the image.
- Reset the local database with `docker compose -f docker/docker-compose.yml down -v` (deletes the volume).

Verify: `curl -fsS http://localhost:3000/api/health` should return HTTP 200.

---

## 3. Render Blueprint

1. Push the repository to GitHub/GitLab.
2. In Render, choose **New → Blueprint** and select the repo. Render reads `render.yaml` from the root.
3. Review the plan: one PostgreSQL 16 database (`mira-postgres`), one Docker web service (`mira-web`), one optional worker (`mira-worker`).
4. Fill in the `sync: false` secrets in the Render dashboard (Clerk, Groq, public app URL). `DATABASE_URL` and `DIRECT_URL` are wired automatically from the managed database.
5. Set `NEXT_PUBLIC_APP_URL` to the final public URL, e.g. `https://mira-web.onrender.com` or your custom domain.
6. Click **Apply**. Render builds with `docker/Dockerfile`, deploys, and monitors `GET /api/health`.
7. Run migrations once after the first deploy:

   Option A — one-off job in the Render shell (Dashboard → service → Shell):
   ```bash
   bun run db:deploy
   ```

   Option B — temporarily add a one-shot job to `render.yaml`:
   ```yaml
   jobs:
     - name: mira-migrate
       runtime: docker
       plan: starter
       dockerfilePath: ./docker/Dockerfile
       dockerContext: .
       dockerCommand: bun run db:deploy
       envVars:
         - key: DATABASE_URL
           fromDatabase:
             name: mira-postgres
             property: connectionString
   ```
   Run it manually from the Render dashboard, then remove it.

8. Remove the `mira-worker` block from `render.yaml` if `apps/worker/index.ts` does not exist in your deployment (it is optional and not present in a default checkout).

Notes:

- Render's Docker runtime requires a paid/instance-based plan; the Free tier does not support custom Dockerfiles.
- Public `NEXT_PUBLIC_*` values are compiled into the client bundle. Changing them requires a rebuild/redeploy.
- Attach a custom domain and enable "Redirect HTTP to HTTPS" in Render before going live.

---

## 4. Environment variable reference

| Variable | Required | Used by | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | web, migrate, worker, Render | Prisma PostgreSQL connection string. Compose default points at `postgres:5432`. |
| `DIRECT_URL` | Recommended | Prisma migrations | Direct database connection (bypasses poolers such as PgBouncer). |
| `POSTGRES_USER` | Compose | postgres | Database user (default `mira`). |
| `POSTGRES_PASSWORD` | Compose | postgres | Database password (default `mira` — change in production). |
| `POSTGRES_DB` | Compose | postgres | Database name (default `mira`). |
| `POSTGRES_PORT` | No | Compose | Host port for PostgreSQL (default 5432). |
| `NODE_ENV` | Yes in prod | web, worker | `production` enables Next.js optimisations. |
| `PORT` | No | web | Server port; Dockerfile sets 3000. |
| `NEXT_PUBLIC_APP_URL` | Yes | web (build time) | Canonical public URL used in links and callbacks. |
| `NEXT_PUBLIC_API_URL` | Yes | web (build time) | Public API base URL (default `http://localhost:3000` in dev). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | web (build time) | Clerk browser key. Safe to expose to clients. Leave blank in dev to use the built-in fallback user. |
| `CLERK_SECRET_KEY` | Yes | web, worker | Clerk server key. **Secret.** |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | No | web (build time) | Clerk auth routes (defaults `/sign-in`, `/sign-up`). |
| `LLM_PROVIDER` | No | web, worker | `groq`, `openai`, `anthropic` or `deterministic` (blueprint uses `groq`). |
| `GROQ_API_KEY` | Yes (Groq) | web, worker | Groq inference API key. **Secret.** |
| `GROQ_MODEL` | No | web, worker | Model id, e.g. `llama-3.3-70b-versatile`. |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Conditional | web, worker | Required only when `LLM_PROVIDER` selects those providers. **Secret.** |
| `WIDGET_ALLOWED_ORIGINS` | Yes | web | Comma-separated storefront origins permitted to embed the widget. Avoid `*` in production. |
| `TENANT_API_KEY_SALT` | Yes | web, worker | Salt for tenant API key hashing. **Secret** — rotate carefully. |
| `FREE_PLAN_MESSAGE_LIMIT` | No | web | Monthly message quota on the free plan (default 250). |
| `NEXT_TELEMETRY_DISABLED` | No | all | Set to `1` to disable Next.js telemetry. |
| `PRISMA_SCHEMA` | No | migrate | Schema path (default `packages/database/prisma/schema.prisma`). |
| `ADMINER_PORT` | No | Compose | Host port for Adminer (default 8080). |

Secrets must never be committed. `.env`, `.env.*` and `node_modules` are excluded by `.dockerignore` and should be in `.gitignore`.

---

## 5. Database migrations

```bash
# Development (creates a migration file)
bun run db:migrate -- --name add_widget_events
# equivalent: bunx prisma migrate dev --name add_widget_events --schema packages/database/prisma/schema.prisma

# Production / CI (applies existing migrations only)
bun run db:deploy
# equivalent: bunx prisma migrate deploy --schema packages/database/prisma/schema.prisma

# After editing packages/database/prisma/schema.prisma
bun run db:generate
```

Rules:

- Never edit an applied migration; create a new one.
- Run `migrate deploy` before rolling out application code that depends on the new schema.
- Back up the database before destructive migrations.
- Prisma Accelerate/pooler connections may require `DIRECT_URL` for migrations.

---

## 6. WordPress plugin installation

1. Copy `plugins/wordpress/` into `wp-content/plugins/mira-ai-shopping-companion/` on the target store.
2. Activate **Mira – AI Shopping Companion** in WP Admin.
3. Open **Settings → Mira** and enter the **Tenant ID** from the Mira dashboard, the API URL (default `https://api.mira.app`) and the server-side **API key**.
4. Set appearance options (avatar URL, primary color, theme, position, auto-minimize, consent mode) and save.
5. Ensure WooCommerce is active if you want cart/order events and product sync.
6. Confirm with `curl -H 'X-WP-Nonce: ...' https://store.example/wp-json/mira/v1/status` (administrator auth required).

Event delivery: the plugin POSTs to `{API_URL}/api/integrations/woocommerce/events` with `Authorization: Bearer <API key>`. Both tenant ID and API key must be configured, otherwise events are skipped. The API key is never sent to the browser.

---

## 7. Widget embed

Automatic embed (plugin enabled) loads:

```html
<script>window.MIRA_TENANT_ID="YOUR_TENANT_ID";window.MIRA_API_URL="https://api.mira.app";</script><script async src="https://api.mira.app/mira-widget.js"></script>
```

Manual alternative for a custom theme (disable the plugin's automatic embed to avoid double loading):

```html
<script>window.MIRA_TENANT_ID="YOUR_TENANT_ID";window.MIRA_API_URL="https://api.mira.app";</script><script async src="https://api.mira.app/mira-widget.js"></script>
```

For per-page placement use `[mira_chat]` (optional `id`, `class` and `label` attributes). A `<noscript>` **Ask Mira** link covers JavaScript-disabled visitors.

---

## 8. Production hardening checklist

- [ ] HTTPS enforced everywhere (Render custom domain + "Redirect HTTP to HTTPS"; TLS termination in front of Compose in production).
- [ ] Strong, unique `POSTGRES_PASSWORD`; database not exposed publicly (remove the `postgres` port mapping or firewall it).
- [ ] All secrets rotated and injected via Render env vars / Docker secrets, never committed (`.env` ignored, no secrets in image layers).
- [ ] Rate limiting on public API routes and `mira/v1/products` at the edge/reverse proxy.
- [ ] CORS restricted to known storefront origins; no wildcard `Access-Control-Allow-Origin` with credentials.
- [ ] `manage_options` capability verified on REST routes; `X-WP-Nonce` required via `mira_rest_require_nonce` when using application passwords.
- [ ] WordPress and plugins kept updated; XML-RPC and REST user enumeration hardened; admin protected (2FA, IP allowlist where feasible).
- [ ] API keys scoped per tenant, rotated periodically, and revocation tested.
- [ ] Event payloads audited to ensure no PII leaks through `mira_woocommerce_event_payload`.
- [ ] Backups configured for PostgreSQL with tested restore; migration run order documented.
- [ ] `GET /api/health` monitored, alerts set for 5xx and failed event deliveries.
- [ ] Security headers (CSP, X-Content-Type-Options, Referrer-Policy) and cookie flags (`Secure`, `HttpOnly`, `SameSite`) configured.
- [ ] Worker queue and idempotency for retried webhook/event processing.

---

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `bun install --frozen-lockfile` fails in Docker | Lockfile missing or stale | Build script falls back to `bun install`; regenerate `bun.lock` locally with `bun install --save-text-lockfile` and commit it. |
| Docker build: "no source files were specified" | Using wildcard COPY with no lockfile | The Dockerfile uses `COPY . .`, so this should not occur; verify the build context is the repo root. |
| `ERROR: apps/web did not produce a .next/standalone output` | `output: 'standalone'` missing | Add it to `apps/web/next.config.*` (owned by the app workstream) and rebuild. |
| Container unhealthy | `/api/health` missing or app crash | Check `docker compose logs web`; ensure the health route exists and `PORT` matches the container's listen port. |
| Database connection refused | Postgres not healthy / wrong host | Use host `postgres` inside Compose, `localhost` on the host; check `depends_on: service_healthy` and `DATABASE_URL`. |
| `P1001` from Prisma migrate | Wrong port or DB not started | Run `docker compose --profile tools run --rm migrate` after postgres is healthy; verify `POSTGRES_*`. |
| Render build ignores secrets | `NEXT_PUBLIC_*` baked at build time | Set values in Render before deploy and redeploy; keep `CLERK_SECRET_KEY`/`GROQ_API_KEY` as dashboard env vars. |
| Widget does not appear | Tenant ID empty, toggle off, or admin page | Check Settings → Mira and the `mira_embed_should_load` filter; the plugin never injects into wp-admin. |
| WooCommerce events missing | API key/tenant unset or non-blocking failures | Configure both; set `mira_woocommerce_event_blocking` to true and enable `WP_DEBUG` to see errors. |
| REST 401/403 | Missing capability or nonce | Authenticate as `manage_options`; pass valid `X-WP-Nonce`, or keep `mira_rest_require_nonce` false for application passwords. |
| `.env` leaked into image | Context root ignore file missing | Copy `docker/.dockerignore` to the build-context root (`mira/.dockerignore`) and rebuild. |
