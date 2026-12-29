<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:lifebank-project-memory -->
## LifeBank Project Memory (AI agents: read first)

This repository is **LifeBank**, the user's blood-donor emergency coordination app.
- **Canonical memory card:** [`docs/PROJECT_MEMORY.md`](docs/PROJECT_MEMORY.md) — read it before making changes.
- **Plain-language guide for the user:** [`docs/LifeBank-Explained-Simply.md`](docs/LifeBank-Explained-Simply.md)
- **Full docs:** `README.md`, `docs/SECURITY.md`.

Non-negotiables (never weaken):
- Eligibility (live-computed, never stored): age 18–65, weight ≥ 45 kg, 90-day (men) / 120-day (women) gap, verified email + phone, available, active account.
- Exact RBC compatibility matrix; same-city-or-PIN matching.
- Phone privacy: donor phone revealed only to the requester of that request after that donor accepts; never in search, open requests, notifications, or emails.
- CSRF on every mutation; role/ownership checks server-side; parameterized queries only.

Quick run: `start-local.cmd` (or `npm run db` + `npm run dev`) → http://localhost:3000. Tests: `npx vitest run`. Seed (`npx tsx src/db/seed.ts`) is destructive — never on real data.
<!-- END:lifebank-project-memory -->
