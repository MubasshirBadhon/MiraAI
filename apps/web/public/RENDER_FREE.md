# Deploying Mira on Render's free tier

`render.yaml` uses `runtime: docker` with a paid/instance plan: Render's Free tier does not build custom Dockerfiles. [`render.free.yaml`](./render.free.yaml) is a drop-in alternative that uses `runtime: node`, `plan: free`, one free PostgreSQL database, and installs Bun during build/start (the Node runtime does not ship with Bun).

No existing deployment file is changed — you choose which blueprint to apply at deploy time.

## Deploy

1. Push the repo to your Git host and connect it to Render.
2. Create **New → Blueprint**. When asked for the blueprint file, choose **`render.free.yaml`** at the repo root (not `render.yaml`).
3. Name the service/web plan as shown in the file (`mira-web`, `mira-postgres-free`) or accept Render's names. Keep `plan: free` for both.
4. Fill in every `sync: false` env var **before** the first build (see below). `NEXT_PUBLIC_*` values are compiled into the browser bundle, so changing them later requires a redeploy.
5. Apply. The build runs `bun install` → `bun run db:generate` → `bun run build`; the service starts with `bun run start` and is monitored at `/api/health`.
6. Attach the custom domain `mira.imagiverseit.com` to the web service and enable **Redirect HTTP to HTTPS**. Set the DNS record Render shows you.
7. After the first successful deploy, run the initial migration once (below).
8. Verify:

```bash
curl -fsS https://mira.imagiverseit.com/api/health
curl -fsSI https://mira.imagiverseit.com/mira-widget.js
```

The widget is served from **`https://mira.imagiverseit.com/mira-widget.js`**. Storefronts using this deployment should set both `window.MIRA_API_URL` and `NEXT_PUBLIC_API_URL` to `https://mira.imagiverseit.com` (see [`examples/README.md`](./examples/README.md)).

## Exact env var values for `mira.imagiverseit.com`

Set these in the Render dashboard (Blueprint env vars marked `sync: false`):

| Key | Value |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | `https://mira.imagiverseit.com` |
| `NEXT_PUBLIC_API_URL` | `https://mira.imagiverseit.com` |
| `WIDGET_ALLOWED_ORIGINS` | `https://your-store.example.com` — comma-separated exact storefront origins; avoid `*` in production |
| `GROQ_API_KEY` | your key from <https://console.groq.com> (secret) |
| `LLM_PROVIDER` | `groq` (already set in the blueprint) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | publishable key from the Clerk dashboard (safe for browser) |
| `CLERK_SECRET_KEY` | secret key from the Clerk dashboard (secret) |
| `ADMIN_EMAILS` | your Clerk login email — unlocks `/admin` (platform control page). In demo mode use `owner@mira.dev`. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/onboarding` — new users must create a store workspace before the dashboard works |
| `TENANT_API_KEY_SALT` | a long random string generated locally, e.g. `openssl rand -hex 32` (secret) |
| `DATABASE_URL` | filled automatically from `mira-postgres-free` (`fromDatabase`); for an external Postgres, comment out the `databases:` block and set this with `sync: false` |
| `DIRECT_URL` | filled automatically from the same database; use a direct (non-pooled) endpoint when using an external provider |

`NEXT_PUBLIC_*` values must be set **before** the build. Do not commit secrets to the repo or to the blueprint file.

If you prefer not to configure Clerk, leave both Clerk keys unset: the app falls back to the built-in development/demo user. Do that only for a private test deployment.

## Initial migration (once, after the first deploy)

Render free services have no automatic migration job. Open the web service's **Shell** tab in the Render dashboard and run:

```bash
curl -fsSL https://bun.sh/install | bash
export PATH="$HOME/.bun/bin:$PATH"
bun install
bun run db:deploy
```

`bun run db:deploy` wraps `prisma migrate deploy --schema packages/database/prisma/schema.prisma`. Run it once now, and again only after pulling in schema changes. Do not run `db:push` or `db:migrate` in production. `bun run db:generate` already runs during every build; it only regenerates the Prisma client and does not touch the database.

If the shell cannot reach the database, double-check that `DATABASE_URL` is present in the service's environment and that the database is in the same Render region.

## Caveats of the free plan

- **Cold starts.** Free web services spin down after roughly 15 minutes of inactivity. The first request after spin-down can take ~30–60 s (Bun/Prisma/Next boot). Render's free health checks can also trigger a spin-up. This is expected; upgrade the plan if you need always-on latency.
- **Slow first build.** Installing Bun, Prisma and Next.js on a small free instance can take several minutes. Build minutes are limited.
- **Free Postgres retention.** Free managed databases have limited storage/connections and no long-term backup/retention guarantee; Render may expire or reclaim idle free databases. Export your data regularly (`pg_dump`) or use an external Postgres provider for anything you care about. Migrations must be reapplied if the database is replaced.
- **No background workers.** This blueprint defines only a web service. Webhooks and catalog sync are handled inline by request handlers; there is no queue, cron, or retry worker. Long-running imports may time out. If you need background processing, add a paid worker service.
- **One process.** In-memory state is not durable; use the database for anything that must survive a restart. Do not scale the free service to multiple instances.
- **CORS.** Add the storefront origin to `WIDGET_ALLOWED_ORIGINS` or widget chat/cart calls will fail even though `/mira-widget.js` loads correctly.

For the standard Docker/paid setup and full environment reference, see [`DEPLOYMENT.md`](./DEPLOYMENT.md). For stack-specific embed instructions, see [`examples/README.md`](./examples/README.md).
