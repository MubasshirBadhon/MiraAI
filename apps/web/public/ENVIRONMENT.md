# Mira — environment variables (what to keep in Render)

Set these in **Render → your web service → Environment**. After changing any variable, click **Manual Deploy → Deploy latest commit** (or push a commit) — env changes alone do not rebuild the Next.js client bundle.

## Required for the site to run at all

| Variable | Value for your setup | Why |
| --- | --- | --- |
| `DATABASE_URL` | From the Render Postgres `connectionString` (auto-wired by the blueprint) | All tenants, chats, carts and memory live here. **If unset, every page and API fails.** |
| `DIRECT_URL` | Same URL, or a direct (non-pooled) endpoint | Used by Prisma migrations. |
| `NODE_ENV` | `production` | Next.js optimisations. |
| `PORT` | `3000` | What Next listens on. |
| `NEXT_PUBLIC_APP_URL` | `https://mira.imagiverseit.com` | Canonical public URL, baked into the client at **build time**. |
| `NEXT_PUBLIC_API_URL` | `https://mira.imagiverseit.com` | The widget is served from `https://mira.imagiverseit.com/mira-widget.js` and calls this base URL. Set both to the same value. |
| `NEXT_TELEMETRY_DISABLED` | `1` | Optional. |

## Required for real AI replies

| Variable | Value | Why |
| --- | --- | --- |
| `LLM_PROVIDER` | `groq` | Free tier for the MVP. Other values: `openai`, `openrouter`, `anthropic`, `deterministic`. |
| `GROQ_API_KEY` | Your key from https://console.groq.com | **Without this, Mira silently uses a rule-based fallback** — it still works, but replies are generic and not LLM-generated. Do not expose it in the browser. |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` | Free, fast, JSON-mode capable. |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `OPENROUTER_API_KEY` | Leave blank unless you switch `LLM_PROVIDER` | Only the selected provider's key is read. |

You can verify the effective mode at **Dashboard → (admin) Platform admin → System diagnostics**.

## Required for customers to create accounts

| Variable | Value | Why |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_test_...` / `pk_live_...` from Clerk | Enables `/sign-in` and `/sign-up`. **Leave both Clerk values blank to run in demo mode** (no login, seeded demo workspace, but `/onboarding` can still create real workspaces owned by the local demo user). |
| `CLERK_SECRET_KEY` | `sk_test_...` / `sk_live_...` | Server-side identity. Never expose it. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` | Clerk route config. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` | Clerk route config. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/dashboard` | Where a signed-in user goes by default. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/onboarding` | **Important:** after signup the user must create/join a store workspace; without this they land on a dashboard with no store. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FORCE_REDIRECT_URL` | `/onboarding` | Optional, guarantees the onboarding path after signup. |

Clerk is the only login provider wired today. A free Clerk application is enough for the MVP.

## Admin control page

| Variable | Value | Why |
| --- | --- | --- |
| `ADMIN_EMAILS` | Your Clerk login email, comma-separated for multiple admins (e.g. `you@gmail.com,partner@gmail.com`) | Unlocks `/admin`. Without it, `/admin` redirects to `/dashboard` and the menu link is hidden. |
| `ADMIN_USER_IDS` | Optional Clerk user IDs | Alternative to email matching. |

In demo mode (no Clerk), add `owner@mira.dev` to `ADMIN_EMAILS` to access `/admin` locally.

## Widget security

| Variable | Value | Why |
| --- | --- | --- |
| `WIDGET_ALLOWED_ORIGINS` | Comma-separated storefront origins, e.g. `https://shop1.com,https://shop2.com` | Browsers block cross-origin calls otherwise. `*` works for development but should be replaced in production. |
| `TENANT_API_KEY_SALT` | Any long random string | Salt for tenant API key hashing; rotate carefully because stored keys are unsalted SHA-256 today. |

## Optional

| Variable | Value | Why |
| --- | --- | --- |
| `FREE_PLAN_MESSAGE_LIMIT` | `250` | Monthly chat quota for the FREE plan. |

## Copy/paste block for your Render service

```bash
NODE_ENV=production
PORT=3000
DATABASE_URL=<from managed Postgres>
DIRECT_URL=<from managed Postgres>
NEXT_PUBLIC_APP_URL=https://mira.imagiverseit.com
NEXT_PUBLIC_API_URL=https://mira.imagiverseit.com
LLM_PROVIDER=groq
GROQ_API_KEY=<your Groq key>
GROQ_MODEL=llama-3.3-70b-versatile
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=<pk_...>
CLERK_SECRET_KEY=<sk_...>
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/onboarding
ADMIN_EMAILS=<your login email>
WIDGET_ALLOWED_ORIGINS=<your storefront origins>
TENANT_API_KEY_SALT=<long random string>
NEXT_TELEMETRY_DISABLED=1
```

## One-time setup after the database is connected

Migrations are **not** automatic on Render. Run once (locally with the production `DATABASE_URL`, or via Render Shell):

```bash
bun install
bun run db:deploy
bun run db:seed   # optional: demo store with 12 products
```

Then sign in, open `/onboarding` to create your store workspace, and import products in **Dashboard → Products**. An empty catalogue means Mira can only ask qualifying questions — it cannot recommend anything.
