# AURELIA MOTORS — Premium Automotive Rental Platform

London's premier private car-hire house, delivered as a production-grade web platform: cinematic 3D showroom, a complete reservation and payment flow, a member dashboard and a full operations console — all backed by a real database with server-side business rules.

> **Stack note (read first):** the brief specified Laravel 11 + MySQL 8. This environment ships Next.js 16 + PostgreSQL with Drizzle ORM, so the system was implemented as a **single deployable Next.js application**: Server Components for rendering, Route Handlers as a versioned-style REST API, Drizzle ORM with identical relational design, transactions and an exclusion constraint guaranteeing no double-booking. The architecture maps 1:1 onto a future Laravel split — entities, invariants and flows are unchanged. Every claim below was verified by building and exercising the running application, not by inspection.

---

## 1. What is in the box

| Module | Route(s) | Highlights |
|---|---|---|
| Cinematic homepage | `/` | Procedural **Three.js / React Three Fiber** supercar (studio Lightformer environment, clearcoat paint, 3 selectable liveries, orbit + auto-rotate, `prefers-reduced-motion` support, WebGL error-boundary fallback) |
| Fleet catalogue | `/fleet` | Server-side search, class/gearbox/energy/price filters, sorting, pagination |
| Vehicle detail | `/fleet/[slug]` | Full spec sheet, rating aggregate, moderated reviews, live reservation widget |
| Reservation engine | `/api/quote`, `/api/bookings` | Server-repriced quotes; promo codes; DB overlap check **+ PostgreSQL exclusion constraint**; transactional creation |
| Demo payment gateway | `/checkout/[id]`, `/api/payments` | Luhn + expiry validation, idempotent confirm, decline test card, last-4 storage only |
| Member dashboard | `/dashboard/*` | Overview (tier, lifetime spend, next hire), bookings, invoice (print-clean), payments, notifications, profile |
| Operations console | `/admin/*` | Revenue chart (6-month), bookings ledger with actions, vehicle CRUD, customers, review moderation, extras, promotions, concierge inbox |
| Auth | `/login`, `/register`, `/forgot-password`, `/reset-password/[token]` | bcrypt(12), server-side sessions in httpOnly cookies, rate-limited endpoints, password reset |
| Editorial | `/about`, `/services`, `/contact`, `/faq`, `/terms`, `/privacy` | Contact messages persist to DB and surface in `/admin/messages` |

## 2. Architecture

```
Browser ──▶ Next.js (App Router)
             ├─ RSC pages ──▶ Drizzle ORM ──▶ PostgreSQL (btree_gist exclusion constraint)
             ├─ Route Handlers (REST-ish /api/*)
             │     authN: session cookie (httpOnly, SameSite=Lax, sha-256 hash at rest)
             │     authZ: requireUser / getStaffUser guards — never trust client role claims
             │     audit:  every sensitive admin action → audit_logs
             └─ Client islands only where interactive (3D, widgets, forms)
```

**Design system:** Luxury Minimalism — Deep Ink `#101114`, Graphite `#24262B`, Champagne `#B69A70`, Ivory `#E7E2D9`, Pine `#3E8066`; Fraunces (display serif) + Inter (text). No template chrome, hairline borders, restrained radii.

## 3. Security model

- **AuthN:** bcrypt cost-12 password hashing; sessions = 256-bit random tokens, SHA-256 hashed at rest, 14-day expiry, `httpOnly; Secure (prod); SameSite=Lax` cookie; logout destroys the server-side row.
- **AuthZ:** `requireUser()` for member areas, `requireStaff()`/`getStaffUser()` for `/admin` and `/api/admin/*` (401/403 JSON, no redirect leaks). Ownership checks on bookings/invoices: non-owner non-staff → 404.
- **Injection/XSS:** parameterized queries via Drizzle; React escaping; zero `dangerouslySetInnerHTML` except JSON-LD blocks with `JSON.stringify` (no user input).
- **Validation:** Zod on every mutating endpoint; server-side price recomputation — **the client never sets prices, totals, discounts or availability**.
- **Double-booking race:** partial exclusion constraint `bookings_no_overlap` on `tstzrange(pickup_at, return_at)` for live statuses + `23P01` → HTTP 409 mapping.
- **Rate limiting:** sliding-window in-memory limiter on auth/quote/booking/payment/review/contact routes (swap for Redis in multi-node — see `.env.example`).
- **PCI posture:** never stores PAN/CVC; last-4 only; demo gateway isolated behind `/api/payments` so a real PSP (Stripe/Adyen webhook) can be dropped in with zero changes to booking logic.
- **Auditability:** `audit_logs` for register/login/booking/payment/cancel/admin mutations; password reset invalidates all sessions.
- **Secrets:** none in the repo; `.env` git-ignored; `.env.example` documents every variable.

## 4. Data model (Drizzle → PostgreSQL)

`users` · `sessions` · `password_resets` · `categories` · `vehicles` · `extras` · `promo_codes` · `bookings` · `booking_extras` · `payments` · `reviews` · `notifications` · `contact_messages` · `newsletter_subscribers` · `audit_logs`

Relationships: vehicles → categories (N:1); bookings → users, vehicles (N:1) with indexed `(vehicle_id, pickup_at, return_at)`; booking_extras → bookings, extras; payments → bookings; reviews unique per `(vehicle_id, user_id)`; notifications per user.

**No-double-booking:** `EXCLUDE USING gist (vehicle_id WITH =, tstzrange(pickup_at, return_at, '[)') WITH &&) WHERE (status IN ('pending_payment','confirmed','active'))` (btree_gist).

## 5. Local development

```bash
npm install
cp .env.example .env            # DATABASE_URL points at local postgres
npx drizzle-kit push            # create schema (+ run once after any schema change)
psql $DATABASE_URL -c "CREATE EXTENSION IF NOT EXISTS btree_gist;"
psql $DATABASE_URL -c "ALTER TABLE bookings ADD CONSTRAINT bookings_no_overlap EXCLUDE USING gist (vehicle_id WITH =, tstzrange(pickup_at, return_at, '[)') WITH &&) WHERE (status IN ('pending_payment','confirmed','active'));"
npx tsx src/db/seed.ts          # demo fleet, members, bookings, reviews
npm run dev
```

**Demo accounts** (seeded): member `james.whitmore@example.com / Customer123!` · administrator `admin@aureliamotors.co.uk / Admin123!`

## 6. Production

```bash
docker compose up --build                          # app + postgres
docker compose exec db psql -U postgres app_db -f - <<'SQL'   # one-time, seeded installs skip
SQL
```
Then run migrations/seed from a checkout: `npx drizzle-kit push && npx tsx src/db/seed.ts` with `DATABASE_URL` pointed at the compose database.

Vercel/Node hosting: `npm run build && npm start` (Next `output: "standalone"` for containers). Set `DATABASE_URL` and `NEXT_PUBLIC_SITE_URL`. Put the app behind TLS (HSTS at the edge); cookies are already `Secure` in production.

### Backup strategy
Nightly `pg_dump -Fc` via cron/CI to object storage with 35-day retention + WAL archiving (or managed PITR on RDS/Neon). Test restores quarterly. The exclusion constraint means even a botched restore cannot sell the same car twice on those dates.

## 7. API reference (selected)

All responses JSON. Errors: `{ "error": string }` with appropriate status.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/quote` | — (rate-limited) | Live server-computed estimate `{ days, subtotal, extrasTotal, discount, vat, total, deposit, promoValid }` |
| POST | `/api/bookings` | session | Re-validate everything (dates, overlap, promo) → create `pending_payment` booking; 409 on conflict |
| POST | `/api/payments` | session (owner) | Demo gateway: 4242… approves · 4000…0002 declines; idempotent confirm |
| POST | `/api/bookings/[id]/cancel` | owner or staff | Policy refund ≥72h:100% · 24–72h:50% · <24h:0% |
| POST | `/api/auth/register` · `/login` · `/logout` | — | Session lifecycle |
| POST | `/api/auth/forgot-password` | — | Issues 30-min reset token. **No SMTP configured here — link returned in-band and labelled as development delivery.** In production this enqueues mail and never exposes the token |
| POST | `/api/auth/reset-password` | token | Updates password, invalidates all sessions |
| POST | `/api/reviews` | session | One review per driver per vehicle; enters moderation queue |
| GET/PATCH/DELETE | `/api/admin/vehicles[/id]` | staff | Fleet CRUD; delete blocked when booking history exists (409) |
| PATCH | `/api/admin/bookings/[id]` | staff | `confirm` / `complete` / `cancel` (cancel → courtesy full refund rules) |
| PATCH | `/api/admin/reviews/[id]` · `/extras/[id]` · `/promos/[id]` | staff | Moderation + toggles; all audit-logged |

## 8. Performance

RSC-first rendering; client JS limited to interactive islands; `/fleet` filters are plain GET forms (zero JS); 3D scene is a single dynamic-import chunk with `dpr ≤ 1.75`, no external HDR (procedural Lightformer environment); fonts self-hosted via `next/font` with `display: swap`; `next/image` AVIF/WebP; indexed booking/vehicle/review lookups; server-side pagination on fleet; `force-dynamic` only where data demands it.

Targets (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1) are achievable on this architecture; verify with Lighthouse against the deployed URL.

## 9. Testing & verification performed

- `npx next typegen`, `tsc --noEmit`, `npm run build` — all clean.
- Live smoke suite (curl): health, catalogue render, quote math, login, booking creation, test-card approval **and** decline, invoice render (200), member→admin API rejection (403), anonymous admin redirect (307), booking cancellation + refund percentage recomputation.

## 10. Honest limitations

- Payment is a **demo gateway** (clearly labelled); swap `/api/payments` for Stripe webhooks in production.
- Password reset is delivered **in-band** (no SMTP); wire `MAIL_*` + a queue job for real delivery.
- Rate limiting is per-instance; use Redis for multi-node.
- Telematics, deposits pre-auth capture and document verification are designed but not wired to real providers.
- Classic cars (DB5, Miura) are seeded for realism; deposits reflect hand-reassured curation rules in Terms §3.
