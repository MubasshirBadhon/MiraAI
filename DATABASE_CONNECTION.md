# Connecting your Render PostgreSQL database

You provided these values:

```
Hostname:  dpg-dc5nb9m1egvs73ciscd0-a
Port:      5432
Database:  mira_db_wq1i
Username:  mira_db_wq1i_user
Password:  <hidden in Render dashboard>
```

Render gives you two ready-made strings — **use those instead of assembling them by hand**:

- **Internal Database URL** — for services running inside Render (same region). Fast, private, no SSL hassles.
- **External Database URL** — for your laptop, migrations, Render Shell, psql, or tools outside Render.

## 1. Easiest path (recommended)

If you deploy with `render.yaml` or `render.free.yaml`, the blueprint already wires `DATABASE_URL` and `DIRECT_URL` from the managed database with `fromDatabase`. **You do not paste the URL manually.** Just make sure the database and web service are in the same Render account/region.

## 2. If you set environment variables manually

In Render → your web service → Environment:

| Key | Value |
| --- | --- |
| `DATABASE_URL` | Paste the **Internal Database URL** (Render service → same region) |
| `DIRECT_URL` | Paste the **External Database URL** (used by migrations) |

If you must build the URL yourself, the pattern is:

```
postgresql://mira_db_wq1i_user:<PASSWORD>@dpg-dc5nb9m1egvs73ciscd0-a:5432/mira_db_wq1i?schema=public
```

For external access the host is usually the internal host plus Render's public suffix, e.g.:

```
postgresql://mira_db_wq1i_user:<PASSWORD>@dpg-dc5nb9m1egvs73ciscd0-a.oregon-postgres.render.com:5432/mira_db_wq1i?schema=public
```

**Copy the exact External Database URL from the Render dashboard** — the suffix depends on the region where your database was created. Do not guess it.

> If your password contains `@`, `:`, `/`, `#`, `%` or spaces, URL-encode it (e.g. `@` → `%40`). A raw password in the URL will fail to parse.

## 3. Run migrations once

The schema is not created automatically. Open your web service in Render → **Shell** and run:

```bash
bun install
bun run db:deploy
```

Optional — add the seeded demo store with 12 products:

```bash
bun run db:seed
```

If Shell has no Bun, use the Render Postgres dashboard's query console only for inspection — migrations should run through the app's shell so Prisma uses the right schema path.

## 4. Verify

- Open `https://mira.imagiverseit.com/api/health` → `{"status":"ok",...}`
- Sign in → `/admin` → **System diagnostics** should show `database: connected`.
- If it shows an error, the `DATABASE_URL` is wrong, the password needs URL-encoding, or the database is in a different region from the web service.

## 5. Common mistakes

| Symptom | Cause |
| --- | --- |
| `password authentication failed` | Wrong password, or special characters not URL-encoded |
| `could not connect to server` | External URL used from inside Render, or wrong region host |
| `relation "Tenant" does not exist` | Migrations were never run |
| `P1001: Can't reach database server` | Database is paused/sleeping, or IP allowlist blocks the connection |
| Site loads but chat has no products | Database connected, but no products imported yet |
