# LifeBank — Project Memory Card (for AI agents)

> Last verified: **2026-12-29**. This is a reference card, not absolute truth — quickly verify current files before relying on details that may have changed.

---

## Identity

- **LifeBank** — Online Blood Donor Registration & Emergency Search web app.
- One account can both **request blood** and **donate blood** (donor profile is optional). **Admins** moderate.
- Medical boundary: LifeBank only connects donors and requesters. The hospital blood bank does final screening, testing, and cross-matching. "Eligible" on the site is never medical clearance.
- Earlier name used in planning docs: "BloodBridge".

## Location (IMPORTANT)

- **Canonical project root:** `C:\Users\prosi\Downloads\blood-donor-registration-system`
- **NOT** `C:\Users\prosi\OneDrive\Desktop\opencode\bloodbridge` — that is an old Phase-1 Vite + Express planning skeleton (outdated, superseded by the Next.js app).

## Key documents

| File | Purpose |
|---|---|
| `README.md` | Features, setup, API contract, demo accounts, deployment |
| `docs/LifeBank-Explained-Simply.md` | Plain-language guide written for the user (Dec 28, 2026) |
| `docs/SECURITY.md` | Implemented security controls + production responsibilities |
| `docs/PROJECT_MEMORY.md` | This memory card |
| `AGENTS.md` | Next.js version rules + pointer to this card |

## Stack

- **Next.js 16.4 (App Router) + React 19.2 + TypeScript**, Tailwind CSS v4, Motion, Lucide icons.
- **PostgreSQL** via **Drizzle ORM** + `pg`. Embedded dev Postgres: `npm run db` (port **5433**, data in `.pgdata/`, database `lifebank_db`).
- Auth: bcryptjs cost 12; JWT (7-day) in `httpOnly` `SameSite=Lax` cookie; double-submit CSRF cookie + `X-CSRF-Token` header on every non-GET route; `tokenVersion` revokes sessions on password reset/block/delete.
- Zod v4 validation; rate limits stored atomically in PostgreSQL; security headers in `next.config.ts`.
- Tests: Vitest — **25 tests** across `tests/domain.test.ts`, `tests/security.test.ts`, `tests/api-flows.integration.test.ts` (real DB flow).
- Vercel project name: `lifebank` (`.vercel/project.json`). **Live URL:** `https://lifebank-one.vercel.app` — pushing `main` to GitHub auto-deploys production.
- **Two databases — know which one you're looking at:** local dev (`.env`) uses embedded PostgreSQL on `127.0.0.1:5433` (`lifebank_db`); the live site uses the Neon cloud DB configured in Vercel (values were pulled locally into `.env.local`, now renamed `.env.local.vercel-backup` so local dev uses the local DB). Live and local data are **separate**: e.g. local has the seeded demo network + `ritesh`, live has the same seed plus real signups made on the deployed site.

## How to run (commands)

| Command | What it does |
|---|---|
| `start-local.cmd` | Starts embedded DB + Next dev server, opens http://localhost:3000 |
| `npm run db` | Embedded PostgreSQL only |
| `npm run dev` | Next.js dev server (http://localhost:3000) |
| `npm run build` / `npm start` | Production build / serve |
| `npx drizzle-kit push --config=drizzle.config.json` | Apply schema directly (dev) |
| `npx drizzle-kit migrate --config=drizzle.config.json` | Apply versioned migrations |
| `npx tsx src/db/seed.ts` | **Destructive** demo seed (truncates tables; refuses production unless `SEED_ALLOW_PRODUCTION=true`) |
| `npx vitest run` | Run all 25 tests (schema must be applied) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript check |

### Demo accounts (local seed only — NOT production secrets)

- Donor + requester: `demo@lifebank.local` / `DemoPass123!` (Maya Fernandes, O+, Mumbai)
- Admin: `admin@lifebank.local` / `AdminPass123!`
- Other seeded donors (e.g. `aarav@lifebank.local`): `DonorPass123!`
- Seed data includes a critical O− request in Mumbai with one accepted donor, plus open/fulfilled/expired requests in other cities.

## Domain rules (must never be weakened)

- **Eligibility — computed live on every read/match/accept, never stored:** age 18–65 inclusive; weight ≥ 45 kg; wait ≥ **90 days (men)** / **120 days (women)** since last whole-blood donation; `available = true`; both email + phone verified; account active. Show exact reasons + `nextEligibleDate`.
- **RBC compatibility (recipient → allowed donor groups):**
  `O−→[O−]` · `O+→[O−,O+]` · `A−→[O−,A−]` · `A+→[O−,O+,A−,A+]` · `B−→[O−,B−]` · `B+→[O−,O+,B−,B+]` · `AB−→[O−,A−,B−,AB−]` · `AB+→[all 8]`
- **Requests:** units 1–20; urgency TTL: **critical 12 h, urgent 36 h, standard 96 h**; caps: **3 active** requests + **5 new per UTC day** per user; IP/account rate limits.
- **Lifecycle:** `open → fulfilled | closed | expired`; `fulfilled → closed`; `closed` and `expired` are terminal. Auto-fulfil when accepted units equal units needed. Expiry applied lazily before reads/actions (no cron required).
- **Donor responses:** `accepted` (pledges 1 unit, reveals donor phone to that requester only) / `declined`; acceptance can be withdrawn while the request is open. Responding re-checks all rules and locks the request row (`SELECT ... FOR UPDATE`) to stop over-counting.
- **Privacy contract:** public search returns only display name (First + last initial), blood group, gender, city, PIN — **never** phone/email/DOB/weight. Open requests never show contacts. Requester sees a donor phone **only for an accepted response on their own request**. Notifications/emails never embed phone numbers. Admin request views never get donor phone.
- **Admin:** block/unblock user (revokes sessions, closes their requests, removes from search), review reports (uphold/dismiss), stats; every action written to `audit_logs`; cannot block self or another admin.
- **Account deletion:** requires password + typed phrase `DELETE MY ACCOUNT`; anonymizes user (email placeholder, phone/password null, name "Deleted user"), deletes donor profile/tokens/notifications, closes open requests, revokes all sessions.

## Code map

| Area | Files |
|---|---|
| Pages | `src/app/{page.tsx, home-experience.tsx, search/, requests/, requests/page.tsx + requests-client.tsx, requests/new/, requests/[id]/, register/, login/, verify/, forgot-password/, reset-password/, dashboard/, profile/, safety/, admin/}` |
| SEO / SSR helpers | `src/app/robots.ts`, `src/app/sitemap.ts`, `src/server/services/stats-service.ts` (shared by `/` SSR and `/api/public/stats`) |
| API routes | `src/app/api/{auth/, donor/profile/, donors/, requests/, notifications/, account/, public/stats/, admin/, health}` |
| Domain logic | `src/lib/domain/blood.ts` (eligibility, compatibility, lifecycle, urgency expiry), `src/lib/domain/privacy.ts` |
| Services | `src/server/services/{auth-service, donor-service, request-service, admin-service}.ts` |
| Repositories | `src/server/repositories/*` (parameterized Drizzle queries) |
| Auth / tokens / mail | `src/server/auth.ts`, `src/server/notifications.ts`, `src/server/rate-limit.ts` |
| Database | `src/db/{schema.ts, index.ts, seed.ts}`, migrations in `drizzle/` |
| Shared libs | `src/lib/{http.ts, validation.ts, client-api.ts, types.ts}`, `src/middleware.ts` (CORS), `next.config.ts` (CSP/headers) |
| Tests | `tests/domain.test.ts`, `tests/security.test.ts`, `tests/api-flows.integration.test.ts` |

## Environment variables (`.env` — never commit real values)

`DATABASE_URL` (local: `postgresql://postgres:postgres@127.0.0.1:5433/lifebank_db`), `JWT_SECRET` (≥32 chars), `APP_ORIGIN` (`http://localhost:3000`), `NOTIFICATION_DRIVER` (`console` locally / `smtp`), `SMTP_URL`, `EMAIL_FROM`, `SMS_WEBHOOK_URL` (blank = console SMS), `DEV_MAILBOX` (`true` local only — returns verification/reset tokens in API responses), `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS` (`true` only to intentionally show demo logins on a demo/staging deployment; production builds hide them by default).

- `.env.local.vercel-backup` = the old Vercel-pulled **cloud** env (Neon DB + AWS/Vercel keys). While it was named `.env.local`, it overrode `.env` and pointed local dev at the live cloud DB — that's why local demo logins failed. Keep it as a backup; don't restore it unless you intend local dev to use the cloud DB.
- `.env.deploy.local` = live-site credentials for manual checks (gitignored, never commit): `LIFE_BANK_URL=https://lifebank-one.vercel.app`, `LIFE_BANK_ADMIN_URL=.../admin`, admin/demo emails + passwords. **The live admin password is different from the local `AdminPass123!` seed password.**
- The live Vercel env has **no SMTP/SMS provider configured** (no `SMTP_URL`/`SMS_WEBHOOK_URL` in the pulled env), so verification emails/OTPs from live signups go only to server logs — real signups stay unverified until manually verified or a provider is configured. Donor search and request creation both require verified email + phone.

## Status (as of 2026-12-29)

- ✅ Full application built and tested (25 tests pass, including a real PostgreSQL integration flow).
- ✅ Plain-language explanation document delivered (`docs/LifeBank-Explained-Simply.md`).
- ✅ Persistent memory set up (this card + `AGENTS.md` pointer + global OpenCode instructions entry).
- ✅ Audit follow-ups (2026-12-29): `/login` demo credentials (incl. admin) hidden in production builds unless `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=true`; `/robots.txt` + `/sitemap.xml` added (`src/app/robots.ts`, `src/app/sitemap.ts`); `/` and `/requests` now server-render initial live data (home stats extracted to `src/server/services/stats-service.ts`; `/` uses `src/app/home-experience.tsx`; `/requests` uses `src/app/requests/requests-client.tsx`).
- ✅ Admin dashboard fix (2026-12-29): `/api/admin/overview` now treats `urgency=` (empty) as no filter and the admin UI omits empty `search`/`status`/`urgency` params — previously every admin tab returned 422 ("Please correct the highlighted information") because the empty urgency filter failed enum validation. Verified all 4 tabs load on local and live.
- ✅ Shipped (2026-12-29): commit `910ee9f` pushed to `origin/main`; Vercel production auto-deploy Ready; verified live `/robots.txt` + `/sitemap.xml` 200, login page hides demo creds, homepage stats + `/requests` SSR present, live Admin → Users works.
- ⚠️ Live data note (2026-12-29): 3 real accounts signed up on the live site on Dec 28 — `Akshay Kumar Chennoju` (donor profile O+, Hyderabad, 68 kg, eligible once verified), `Kodali Amulya` (no donor profile), `Yttt` (`sudhasrineelagiri@gmail.com`, no donor profile). All 3 have **email + phone unverified**, so they don't appear in donor search and can't create requests. No live SMTP/SMS delivery configured. User has not yet confirmed verifying them in the cloud DB.
- 🔧 Local env state (2026-12-29): `.env.local` renamed to `.env.local.vercel-backup` so local dev uses `.env` → embedded local Postgres (`start-local.cmd` works with seeded demo logins again). Local dev server is normally stopped; embedded DB may be left running on port 5433. Local admin: `admin@lifebank.local` / `AdminPass123!`; live admin: password from `.env.deploy.local` (`LIFE_BANK_ADMIN_PASSWORD`).
- ⏳ Before real-world use (tracked in `docs/SECURITY.md` → "Production responsibilities"): hosting + custom domain, real SMTP/SMS providers, `DEV_MAILBOX=false`, production secrets via secrets manager, HTTPS/exact origin, backups + monitoring, staffed moderation + hospital verification, legal/health-privacy review, independent pen test, expiry cron if exact-minute expiry is needed.

## User preferences observed

- User calls the project **"LifeBank"** (older name: LifeBank/BloodBridge) and asks for documents explained **in simple, non-technical words**.
- User wants future sessions to recall this project automatically when they mention it.
- User previously tried the Desktop `bloodbridge` Phase-1 skeleton; the real working app is this Next.js repository in Downloads.

## How future agents should use this card

1. When the user mentions LifeBank, read this card (and `docs/LifeBank-Explained-Simply.md` for the latest plain-language overview).
2. Verify current state in the repository (files, tests) before making claims or edits — this card can go stale.
3. Keep this card updated when major facts change (routes, rules, status, setup commands).
