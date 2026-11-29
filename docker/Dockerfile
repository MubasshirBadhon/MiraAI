# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# Mira monorepo image.
#
# Stage "build"  : full source + dependencies (also used by the migrate job).
# Stage "runner" : slim Next.js standalone runtime, non-root, Node for serving.
#
# Build context must be the monorepo root (see docker/docker-compose.yml):
#   docker build -f docker/Dockerfile -t mira-web ..
# ---------------------------------------------------------------------------

FROM oven/bun:1.4-alpine AS build

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Public environment variables must be present at build time for Next.js to
# inline them into the client bundle.
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}

# Copy everything from the workspace root. This keeps root package.json,
# optional bun.lock/bun.lockb, and every apps/* and packages/* workspace
# together, and works whether or not a lockfile exists. .dockerignore removes
# node_modules, .next, .git, .env, etc. from the context.
COPY . .

# Install dependencies. Frozen lockfile is preferred but best-effort: a fresh
# checkout without a lockfile still builds via a plain install.
RUN if [ -f bun.lock ] || [ -f bun.lockb ]; then \
      bun install --frozen-lockfile || bun install; \
    else \
      bun install; \
    fi

# Generate the Prisma client when a schema is present (the root db:generate
# script already targets packages/database/prisma/schema.prisma).
RUN if [ -f packages/database/prisma/schema.prisma ]; then \
      bun run db:generate || true; \
    elif [ -f prisma/schema.prisma ]; then \
      bunx prisma generate || true; \
    fi

# Build the embeddable widget and copy it (plus the WordPress plugin docs)
# into apps/web/public so /mira-widget.js is served by the web app.
RUN bun run widget:build && bun run assets:sync

# Requires apps/web/next.config.* to set output: 'standalone'.
RUN bun run --cwd apps/web build \
    && test -d apps/web/.next/standalone \
    || (echo "ERROR: apps/web did not produce a .next/standalone output" >&2; exit 1)

# ---------------------------------------------------------------------------
FROM oven/bun:1.4-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Next.js standalone server is executed with Node (Bun remains available for
# tooling and health checks).
RUN apk add --no-cache nodejs \
    && addgroup -S mira \
    && adduser -S -G mira mira \
    && chown -R mira:mira /app

# The standalone directory already contains the traced node_modules and
# apps/web/server.js for monorepo layouts.
COPY --from=build --chown=mira:mira /app/apps/web/.next/standalone ./
COPY --from=build --chown=mira:mira /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=mira:mira /app/apps/web/public ./apps/web/public

USER mira
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(function(r){process.exit(r.ok?0:1)}).catch(function(){process.exit(1)})"

CMD ["node", "apps/web/server.js"]
