# Deployment Guide — Aurelia Motors

This platform ships as a **single Next.js application** (Server Components + REST-style
route handlers + Drizzle ORM on PostgreSQL). The stack topology, TLS edge, worker and
database are containerised and production-ready.

---

## 1. Architecture

```
Internet ──► nginx (:80/:443) ──► app:3000 (Next.js, standalone, non-root)
                                      │
                      ┌───────────────┴───────────────┐
                      ▼                               ▼
                 db (PostgreSQL, internal)      redis (internal)
                      ▲
                 worker (scheduler + daily pg_dump)
```

* `db` and `redis` live on an **internal network** — no published ports, unreachable
  from the internet.
* Only nginx publishes ports 80/443.
* The app image is a **multi-stage build** (`deps → builder → runner`), runs as the
  unprivileged `aurelia` user, and contains **no `.env` and no secrets**.

## 2. Local development

```bash
cp .env.example .env
npm ci
npx drizzle-kit push
psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS btree_gist;"
psql "$DATABASE_URL" -f docker/postgres-init.sql
npx tsx src/db/seed.ts
npm run dev
```

Docker-based development (hot reload):

```bash
docker compose -f docker-compose.dev.yml up --build   # Dockerfile.dev
```

## 3. Staging / production with Compose

```bash
# 1. Secrets
cp .env.example .env
$EDITOR .env                    # set POSTGRES_PASSWORD, DATABASE_URL, NEXT_PUBLIC_SITE_URL

# 2. TLS certificates (Let's Encrypt)
mkdir -p certs
docker run --rm -v "$PWD/certs:/etc/letsencrypt" -v "$PWD/www:/var/www/certbot" \
  certbot/certbot certonly --webroot -w /var/www/certbot \
  -d your-domain.example --agree-tos -o your@email.example

# 3. Build & start (db/redis stay internal; only nginx is exposed)
TAG=$(git rev-parse --short HEAD) docker compose up -d --build

# 4. Migrate + seed (first run only)
docker compose exec app npx drizzle-kit push
docker compose exec app npx tsx src/db/seed.ts

# 5. Verify
curl -fsS http://localhost/healthz
curl -fsS https://your-domain.example/api/health
```

Application logs: `docker compose logs -f app worker nginx`.
Structured JSON lines from the app/worker feed directly into your log pipeline.

## 4. CI/CD (GitHub Actions)

`.github/workflows/ci.yml` runs on every push/PR:

| Job | Purpose | Blocks deploy? |
|---|---|---|
| `quality` | `next typegen`, `tsc --noEmit`, ESLint | ✅ |
| `test` | vitest unit + **live Postgres** constraint tests (with seeded schema) | ✅ |
| `build` | production `next build` + artefact upload | ✅ |
| `integration` | boots the built server, runs **health + full suite incl. admin RBAC** | ✅ |
| `deploy-gate` | release artefact verification; deploy step is a gated, documented stub | ✅ (needs all) |

**Nothing deploys if any critical test fails** — `deploy-gate` declares `needs:` on every
job. To ship for real, uncomment the deploy step and provide `DEPLOY_TOKEN`.

## 5. Reverse proxy & TLS

`nginx/default.conf` provides: HTTPS termination, HTTP→HTTPS redirect, ACME webroot
path, security headers, `client_max_body_size 2m`, per-IP rate limits (`/api` 10 r/s,
`/api/auth` 3 r/s, connection caps), gzip, immutable caching for `/_next/static`,
no-store for HTML/API, and WebSocket upgrade passthrough.

HSTS is present but commented until HTTPS is confirmed — enable it in
`nginx/default.conf` after the first successful TLS rollout.

## 6. Database migrations

1. `npx drizzle-kit push` (dev/staging) — applies schema diffs.
2. Invariants (btree_gist + `bookings_no_overlap`) ship in `docker/postgres-init.sql`
   and run automatically on a **fresh** database; on existing databases apply once:
   `psql "$DATABASE_URL" -f docker/postgres-init.sql`.
3. Migrations run **before** the new app version serves traffic (step 4 ordering above);
   the schema is additive — rollback = redeploy previous image (see BACKUP.md for data).

## 7. Rollback

```bash
TAG=<previous-sha> docker compose up -d app worker   # images are tagged by git SHA
```

## 8. Monitoring

* **Health**: nginx `/healthz` (edge) · app `/api/health` (process) — used by compose
  healthchecks and CI.
* **Queue/worker**: heartbeat file + JSON logs (`svc":"worker"`), container healthcheck
  fails if the heartbeat is >3 min old.
* **Logs**: JSON lines from app and worker (`ts, level, msg`) → stdout → `docker logs`,
  Filebeat, or your aggregator. Errors are logged with context; production never returns
  stack traces to clients (Next renders the generic `error.tsx` boundary; API routes
  return `{error}` only).
* **Database**: `pg_stat_statements` recommended; `pg_isready` healthcheck; watch
  connection counts, replication lag (if any) and table growth.
* **Performance**: wire `OTEL_EXPORTER_OTLP_ENDPOINT` (see `.env.example`) or inject
  Real User Monitoring; Core Web Vitals targets are documented in README §7.
