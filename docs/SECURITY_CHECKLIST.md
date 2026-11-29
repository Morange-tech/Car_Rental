# Security Checklist — Aurelia Motors

## 1. Transport & sessions
- [x] HTTPS enforced at the edge (nginx :443, HTTP→301); TLS 1.2/1.3, modern cipher suite
- [x] HSTS header configured (enable `Strict-Transport-Security` in `nginx/default.conf` after TLS rollout)
- [x] Session cookie: `httpOnly`, `SameSite=Lax`, `Secure` (production), server-side random 256-bit token **hashed at rest**, 14-day expiry, destroyed on logout and on password reset
- [x] Rate limiting: nginx per-IP (`/api` 10 r/s, `/api/auth` 3 r/s) **plus** application sliding-window limits on login/register/reset/quote/booking/payment/review/contact

## 2. Application security
- [x] Passwords: bcrypt cost 12; login verifies against a dummy hash to blunt user-enumeration timing
- [x] Authorization: `requireUser()` / `requireStaff()` / `getStaffUser(min)` — role rank enforced **server-side on every admin route**; ownership checks on bookings/invoices (404 for non-owners)
- [x] Validation: Zod on every mutating endpoint; prices, discounts, availability and roles are **never** trusted from the client
- [x] SQL injection: parameterised queries only (Drizzle ORM)
- [x] XSS: React escaping; the only `dangerouslySetInnerHTML` is `JSON.stringify`-ed JSON-LD
- [x] CSRF: cookie is `SameSite=Lax` + all mutations are `POST/PATCH` with `Content-Type: application/json` (not form-postable cross-origin) — documented trade-off vs token-per-form
- [x] Double-booking: PostgreSQL exclusion constraint `bookings_no_overlap` (23P01 → HTTP 409)
- [x] Audit log: register/login/booking/payment/cancel + every admin mutation + **PII reveal** (`customer.pii_revealed`)
- [x] Mass assignment: explicit Zod schemas + explicit column sets on every write
- [x] Error handling: clients receive `{error}` messages only — no stack traces, no env values; `poweredByHeader: false`; `productionBrowserSourceMaps: false`

## 3. Headers & CSP
- [x] `Content-Security-Policy` (Next `headers()`), `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `X-Robots-Tag: noindex` on `/api`
- [ ] Upgrade `script-src` to nonce-based (remove `'unsafe-inline'`) — requires moving JSON-LD to server render + Next nonce wiring
- [ ] Add `Strict-Transport-Security` at nginx after TLS confirmed

## 4. Infrastructure & secrets
- [x] `.env` git-ignored; `.env.example` documents every variable; **no secrets in images** (Dockerfile copies only build artefacts)
- [x] PostgreSQL and Redis on an **internal network with no published ports**
- [x] Non-root user (`aurelia`) in all image stages; multi-stage build; minimal packages
- [x] Request size limit 2 MB (nginx + Next `serverActions.bodySizeLimit` match)
- [x] CORS: same-origin only — no CORS headers are emitted; the API refuses cross-site credential use by design
- [ ] Production database account: create a least-privilege role instead of superuser:
  `CREATE ROLE aurelia_app LOGIN PASSWORD '…'; GRANT CONNECT ON DATABASE app_db TO aurelia_app; GRANT USAGE, SELECT ON ALL TABLES IN SCHEMA public TO aurelia_app;` and set `DATABASE_URL` to it (migrations run with a separate owner role)
- [ ] Rotate `POSTGRES_PASSWORD` and any integration secrets via your platform's secret store

## 5. Files & uploads
- [x] Uploads are limited to 2 MB and are **URL-referenced** (no arbitrary file writes); admin image fields validate `z.string().url()`
- [ ] If local uploads are introduced: store outside `public/`, randomise filenames, validate MIME by magic bytes, serve through nginx with `X-Content-Type-Options: nosniff`, never execute

## 6. Payments
- [x] Demo gateway stores **last-4 only** — no PAN/CVC anywhere in the database or logs
- [ ] Production PSP: verify webhook signatures (Stripe `Stripe-Signature` / Adyen HMAC) inside the route before trusting any state change; idempotency keys on charge creation

## 7. Monitoring & response
- [x] Structured JSON logs (app + worker), health endpoints at edge and app, worker heartbeat healthcheck
- [x] `docs/BACKUP.md` — nightly dumps, retention, tested restore procedure
- [ ] Wire `SENTRY_DSN` (or equivalent) for error alerting; page on `level:error` spike
- [ ] Dependabot/renovate + `npm audit` gate in CI; rotate and patch base images monthly

## 8. Pre-production sign-off
- [ ] TLS valid, HSTS enabled, HTTP→HTTPS only
- [ ] Least-privilege DB role applied
- [ ] `POSTGRES_PASSWORD` ≥ 20 chars, stored in secret manager
- [ ] Backup restore rehearsed this quarter
- [ ] `npx vitest run` green (28 tests) + CI pipeline green on the release SHA
- [ ] Pen-test smoke: rate-limit observed, CSP reported, no stack traces on 500s
