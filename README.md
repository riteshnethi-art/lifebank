# LifeBank — Online Blood Donor Registration & Emergency Search

LifeBank is a working, privacy-first blood donor and emergency coordination system. One verified account can create requests and maintain a donor profile. The server enforces medical eligibility, exact red-blood-cell compatibility, request lifecycle rules, and acceptance-only phone disclosure.

> **Medical boundary:** LifeBank only connects donors and requesters. A licensed blood bank performs final medical screening, infectious-disease testing, blood-group confirmation, and cross-matching. An “eligible” result is not medical clearance.

## Runtime and architecture, in plain language

The managed project runtime supplies **Next.js App Router, React, PostgreSQL, and Drizzle**. This implementation therefore uses React inside Next.js rather than a second Vite bundle, and Next route handlers rather than a second Express process. It does **not** claim that a separate Vite/Express server is running.

The requested backend boundaries are preserved:

- **Route / controller:** files under `src/app/api` parse input, check authentication, call a service, and shape the HTTP response.
- **Service:** files under `src/server/services` contain account, eligibility/search, matching, response, lifecycle, and moderation business rules.
- **Repository / query:** files under `src/server/repositories` contain Drizzle/PostgreSQL queries.
- **Domain:** `src/lib/domain` contains pure medical, compatibility, lifecycle, and privacy functions shared by UI and tests.
- **Database driver:** Drizzle uses the `pg` connection pool in `src/db/index.ts`. User values are bound parameters (`$1`, `$2`, …), never interpolated SQL text. Static seed/DDL statements contain no user input.
- **Security headers:** `next.config.ts` applies the Helmet-equivalent headers at the Next layer (CSP, frame denial, nosniff, no-referrer, permissions policy). `src/middleware.ts` and `src/lib/http.ts` enforce strict credentialed CORS.

## What is implemented

### Account and verification
- Registration with normalized email, international phone, and strong-password rules.
- bcrypt hashing at cost factor **12**.
- JWT in a seven-day `httpOnly`, `SameSite=Lax` cookie; `Secure` in production.
- Double-submit CSRF cookie plus `X-CSRF-Token` header on every mutation, including login.
- Email verification, six-digit phone OTP, resend limits, forgot/reset password.
- Reset tokens and OTPs are stored as SHA-256 hashes, expire, and are consumed atomically once.
- Password reset increments the account token version, revoking all existing JWTs.
- Blocked, deleted, or stale-token sessions cannot authenticate.

### Donor profile and search
- Blood group, gender, birth date, weight, city, PIN, last donation, and availability.
- Inclusive age range **18–65**; weight **45 kg or more**.
- Whole-blood gaps: **90 days for men**, **120 days for women**.
- Exact reasons and next eligible date, with the same calculator mirrored in the UI.
- Temporarily ineligible profiles can be saved but cannot be searched, matched, or accepted.
- Search by required group and city or exact PIN; optional compatible-group expansion.
- Real pagination and eligible/available/verified/active filtering.
- Public results allow-list only display name, group, gender, city, and PIN. Phone/email are not selected by the search query.

### Emergency coordination
- Verified requester, hospital details, group, 1–20 units, urgency, location, and optional notes.
- Limits: **3 active requests** and **5 new requests per UTC day**, plus IP/account rate limits.
- Automatic same-city-or-PIN matching with exact RBC compatibility and live eligibility.
- In-app notifications and email through a swappable notification adapter.
- Accept, withdraw acceptance, or decline; one acceptance pledges one unit.
- A PostgreSQL row lock serializes responses for a request to prevent concurrent over-counting.
- Automatic fulfillment at the requested units; valid transitions only:
  - `open → fulfilled | closed | expired`
  - `fulfilled → closed`
  - `closed` and `expired` are terminal.
- Expiry windows: critical 12 hours, urgent 36 hours, standard 96 hours. Expiry is applied before request/search-stat/admin reads and before responses, so an expired request cannot accept donors even if no scheduled job is installed.
- A requester sees a donor’s phone **only for that donor’s accepted response to their own request**.
- Private fake/suspicious request reports.

### Administration and data rights
- Role-checked user/request/report filtering and pagination.
- Block/unblock with session revocation, request closure, reason, and audit record.
- Uphold/dismiss reports, optionally close the reported request.
- Reports for group/city donor distribution, eligible counts, daily volume, urgency, outcomes, and fulfillment rate.
- Self-service deletion with password and typed confirmation. It removes the donor profile/contact/tokens/notifications, closes open requests, anonymizes historical ownership, and revokes sessions.

## Project map

```text
.
├── drizzle/                       # Versioned SQL migrations and snapshots
├── src
│   ├── app
│   │   ├── admin/                 # Admin statistics, users, requests, reports
│   │   ├── api/
│   │   │   ├── account/           # Authenticated anonymizing deletion
│   │   │   ├── admin/             # Admin overview and actions
│   │   │   ├── auth/              # Session, OTP, verification, recovery, CSRF
│   │   │   ├── donor/profile/     # Owner-only donor profile GET/PUT
│   │   │   ├── donors/            # Public privacy-safe search
│   │   │   ├── notifications/     # Owner-only list and read state
│   │   │   ├── public/stats/      # Non-sensitive live network stats
│   │   │   └── requests/          # List/create/detail/respond/report/lifecycle
│   │   ├── dashboard/             # Shared account workspace and alerts
│   │   ├── forgot-password/
│   │   ├── login/
│   │   ├── profile/               # Eligibility editor and deletion UI
│   │   ├── register/
│   │   ├── requests/              # List, creation, and detail workflows
│   │   ├── reset-password/
│   │   ├── search/                # Compatible donor search
│   │   ├── safety/                # Medical/privacy/donation guidance
│   │   └── verify/                # Email and phone verification
│   ├── components/                # Shared session, navigation, safety, badges
│   ├── db/
│   │   ├── index.ts               # pg pool + Drizzle client
│   │   ├── schema.ts              # Tables, constraints, indexes, relations
│   │   └── seed.ts                # Destructive, realistic demo seed
│   ├── lib/
│   │   ├── domain/                # Blood rules and privacy decisions
│   │   ├── client-api.ts          # Browser fetch + CSRF handling
│   │   ├── http.ts                # API guard, errors, Zod parsing, CORS
│   │   ├── types.ts               # Shared UI DTOs
│   │   └── validation.ts          # Server-side Zod schemas
│   ├── middleware.ts              # Strict CORS preflight handling
│   └── server/
│       ├── repositories/          # Parameterized donor/request queries
│       ├── services/              # Auth, donor, request, admin rules
│       ├── auth.ts                # JWT/cookie/session helpers
│       ├── notifications.ts       # Token service + console/SMTP/SMS adapters
│       └── rate-limit.ts          # Atomic PostgreSQL rate-limit windows
├── tests/
│   ├── domain.test.ts             # Matrix, eligibility, lifecycle, privacy
│   ├── security.test.ts           # Validation and bcrypt baseline
│   └── api-flows.integration.test.ts # Real database end-to-end service flow
├── .env.example                   # Every supported setting, no real secrets
├── drizzle.config.json
├── next.config.ts                 # Secure response headers
└── vitest.config.ts
```

## Database relationships

```text
users 1────────0..1 donor_profiles
users 1────────0..* emergency_requests (requester; SET NULL on anonymization)
users 1────────0..* request_responses (donor)
emergency_requests 1────────0..* request_responses
emergency_requests 1────────0..* notifications
users 1────────0..* notifications
users 1────────0..* verification_tokens
emergency_requests 1────────0..* request_reports
users 1────────0..* request_reports (reporter / reviewer)
users 1────────0..* audit_logs (actor)
rate_limits (independent atomic buckets)
```

Important constraints include unique normalized account email/phone, unique request+donor response, unique request+reporter report, PIN patterns, positive unit ranges, accepted units not exceeding requested units, weight range, expiring token hashes, and indexes for donor search, public requests, expiry, responses, notifications, and moderation.

## Local setup

### 1. Install and configure

```bash
npm install
cp .env.example .env
```

Generate a strong local JWT secret and put it in `.env`:

```bash
openssl rand -base64 48
```

Required settings:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Random value of at least 32 characters |
| `APP_ORIGIN` | Exact web origin, initially `http://localhost:3000` |
| `NOTIFICATION_DRIVER` | `console` locally or `smtp` for real email |
| `DEV_MAILBOX` | `true` only for local testing; returns verification/reset tokens in API responses |
| `SMTP_URL` | Optional SMTP connection URL when using `smtp` |
| `EMAIL_FROM` | Sender used by SMTP |
| `SMS_WEBHOOK_URL` | Optional HTTPS JSON webhook `{ to, message }`; blank uses console |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Demo seed only; not application login defaults |

No provider key is hardcoded. Console delivery is a real local adapter, not simulated delivery: messages appear in the server terminal. With `DEV_MAILBOX=true`, the local UI also offers the returned token/OTP so verification can be completed without email infrastructure. Set it to `false` publicly.

### Local database (optional, bundled for development)

This repository includes an embedded PostgreSQL server for local development, listening on port **5433** with data stored in `.pgdata/` and database `lifebank_db`:

```powershell
npm run db
```

Or double-click `start-local.cmd`, which starts the database if it is not already running, starts the Next.js dev server, and opens http://localhost:3000. Keep both terminal windows open. This setup expects `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/lifebank_db` in `.env`.

To use any other PostgreSQL server instead, skip this step and point `DATABASE_URL` (and `drizzle.config.json`) at your own database.

### 2. Create and migrate PostgreSQL

Create an empty database and update `DATABASE_URL`, then either apply the current schema directly during development:

```bash
npx drizzle-kit push --config=drizzle.config.json
```

Or apply versioned SQL migrations in a managed environment:

```bash
npx drizzle-kit migrate --config=drizzle.config.json
```

After changing `src/db/schema.ts`, create a new migration; do not rewrite an applied migration:

```bash
npx drizzle-kit generate --config=drizzle.config.json --name=describe_the_change
```

### 3. Seed realistic demo data (optional and destructive)

```bash
npx tsx src/db/seed.ts
```

**Warning:** this truncates LifeBank tables. Never run it against valuable data. Production execution also requires the explicit `SEED_ALLOW_PRODUCTION=true` opt-in.

The seed creates an admin, a combined donor/requester, 20 individually varied donors covering all eight blood groups, eligible/ineligible/ unavailable states, open/fulfilled/expired requests, responses, reports, and notifications.

- Donor/requester: `demo@lifebank.local` / `DemoPass123!`
- Admin: `admin@lifebank.local` / `AdminPass123!`
- Other seeded donors: their listed email / `DonorPass123!`

The login page shows these demo credentials with a "Fill demo credentials" button only during local `npm run dev`, or on a demo deployment where `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=true` is explicitly set. Production builds hide them by default (see audit finding S-1).

### 4. Start

```bash
npm run dev
```

Open `http://localhost:3000`.

Production check:

```bash
npm run build
npm run start
```

## Automated tests

Apply the schema first. The integration test creates and cleans up its own isolated users/request; seed data is not required.

```bash
npx vitest run
```

The suite contains **25 tests** across three files. It covers every RBC row, age/weight/gap boundaries, next dates, lifecycle, exact privacy decisions, input validation, bcrypt cost, and a real PostgreSQL register → verify → profile → search → match → accept → fulfill → owner-only contact → single-use reset flow.

Run only fast tests while editing domain code:

```bash
npx vitest run tests/domain.test.ts tests/security.test.ts
```

## REST API contract

All responses use `{ "data": ... }` on success. Errors use `{ "error", "code", "fields?" }` with no stack trace. Validation failures return 422; authentication 401; permission 403; missing resources 404; invalid state 409; limits 429. Every non-GET route requires the CSRF header. Authenticated routes also require the session cookie.

| Method and path | Access | Behavior |
|---|---|---|
| `GET /api/health` | Public | Runtime health check |
| `GET /api/auth/csrf` | Public | Creates double-submit CSRF cookie and returns token |
| `POST /api/auth/register` | Public, limited | Creates account and issues email/phone verification |
| `POST /api/auth/login` | Public, strictly limited | Verifies bcrypt and sets JWT cookie |
| `POST /api/auth/logout` | Signed in or stale session | Clears session and CSRF cookies |
| `GET /api/auth/me` | Optional session | Returns safe account, own profile/eligibility, unread count |
| `POST /api/auth/verify-email` | Public, limited | Consumes email token |
| `POST /api/auth/verify-phone` | User, limited | Consumes signed-in user’s six-digit OTP |
| `POST /api/auth/resend` | User, limited | Resends `email` or `phone` verification |
| `POST /api/auth/forgot-password` | Public, limited | Generic response; issues hashed 30-minute token |
| `POST /api/auth/reset-password` | Public, limited | Consumes token, updates hash, revokes sessions |
| `GET /api/donor/profile` | Owner | Returns full own profile and eligibility |
| `PUT /api/donor/profile` | Owner | Upserts validated profile and recalculates eligibility |
| `GET /api/donors` | Public, limited | `bloodGroup`, `city` or `pinCode`, `compatible`, `page`, `limit`; no contacts |
| `GET /api/requests` | Public/private | `scope=public|mine|matched`, optional status, pagination |
| `POST /api/requests` | Verified user, limited | Creates and matches a genuine request |
| `GET /api/requests/:id` | Optional session | Public request; owner receives conditional responses |
| `PATCH /api/requests/:id` | Owner/admin | `status=fulfilled|closed`; validates transition |
| `POST /api/requests/:id/respond` | Verified eligible donor | `action=accepted|declined`; rechecks every match rule |
| `POST /api/requests/:id/report` | Signed-in non-owner | Files one private report per request/account |
| `GET /api/notifications` | Owner | Lists own alerts |
| `PATCH /api/notifications` | Owner | Marks one owned alert read using `id` |
| `DELETE /api/account` | Owner + password | Requires `confirmation=DELETE MY ACCOUNT`; anonymizes |
| `GET /api/public/stats` | Public | Aggregate counts and contact-free recent open requests |
| `GET /api/admin/overview` | Admin | `resource=stats|users|requests|reports` plus filters/page |
| `POST /api/admin/actions` | Admin | Block/unblock or resolve/dismiss reports; writes audit |

### Manual API smoke test

Get a CSRF cookie/token and store it in a shell variable:

```bash
CSRF=$(curl -sS -c /tmp/lifebank.cookies http://localhost:3000/api/auth/csrf | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).data.token))')
```

Sign in with the seeded demo account:

```bash
curl -sS -b /tmp/lifebank.cookies -c /tmp/lifebank.cookies \
  -H "Content-Type: application/json" -H "X-CSRF-Token: $CSRF" \
  -d '{"email":"demo@lifebank.local","password":"DemoPass123!"}' \
  http://localhost:3000/api/auth/login
```

Read your session and privacy-safe search:

```bash
curl -sS -b /tmp/lifebank.cookies http://localhost:3000/api/auth/me
curl -sS 'http://localhost:3000/api/donors?bloodGroup=O-&city=Mumbai&compatible=true&page=1&limit=8'
```

Expected: login returns the safe user object, `/me` includes the demo donor profile, and search contains no `phone`, `email`, `passwordHash`, or full birth/medical fields.

## UI verification walkthrough

1. Open Search, choose **AB+**, enter **Chennai**, and search with compatible groups enabled. Confirm results can include all compatible groups and no phone button exists.
2. Sign in as `demo@lifebank.local`. Open Dashboard to see real eligibility, requests, responses, and notifications.
3. Open Donor Profile. Enter a last donation less than 90/120 days ago; confirm the exact future date appears. Save, then confirm the profile is not presented as matchable.
4. Create a request with a unique test hospital/city. Confirm the returned matched-donor count and expiry. Do this only in the demo database.
5. Open the seeded critical Mumbai O- request as demo. Its accepted donor response displays a phone because the donor accepted. Open the same request in a private browser while signed out; no responses or phone appear.
6. Sign in as a matched donor, respond to an open request, and verify accepted-unit progress. Withdraw while still open and verify the count decreases.
7. Report a request from a non-owner account. Sign in as admin, review the report, dismiss or uphold it, and confirm the audit entry.
8. Admin → Users: block a non-admin demo donor with a reason. Confirm sign-in is revoked and search/matching excludes them; restore afterward.
9. Use Forgot Password with the local mailbox enabled. Complete the returned reset link, then verify the old password fails and the link cannot be reused.
10. For deletion testing, register a disposable account rather than deleting the shared demo. Complete password + phrase confirmation and verify session removal.

## Free-tier-friendly deployment

A typical no-cost starting point is **Vercel** for Next.js and **Neon** for PostgreSQL. Free-tier limits and product names can change; check their current terms before relying on them for a real emergency service.

1. Push the repository without `.env`.
2. Create a PostgreSQL database. Use its pooled connection for the deployed app.
3. Import the project into Vercel and set `DATABASE_URL`, a newly generated `JWT_SECRET`, exact `APP_ORIGIN`, `NOTIFICATION_DRIVER=smtp`, `SMTP_URL`, `EMAIL_FROM`, and `DEV_MAILBOX=false`.
4. Run `npx drizzle-kit migrate --config=drizzle.config.json` from a trusted machine/CI with the production `DATABASE_URL`. Do not run the demo seed.
5. Configure a real SMS webhook if phone OTP must be delivered; console SMS is local-only.
6. Deploy and verify `/api/health`, registration, verification delivery, login, search, and a controlled test request.
7. Add database backups, provider delivery monitoring, centralized logs/alerts, and an uptime monitor before real-world use. Vercel Cron or another scheduler may periodically invoke the same expiry update, but lazy server expiry already prevents stale acceptance.

See `docs/SECURITY.md` for the production checklist and remaining operational responsibilities.
