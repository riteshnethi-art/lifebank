# Security, privacy, and rule audit

This checklist distinguishes controls implemented in code from operational work required before a real clinical deployment.

## Implemented controls

- [x] Zod validation on mutation bodies, search/list query strings, and UUID path extraction.
- [x] Structured 4xx responses; unexpected exceptions logged server-side and returned as a generic 500 without a stack.
- [x] Drizzle/pg parameter binding for user values; no user-input SQL interpolation.
- [x] bcrypt cost 12; password hashes never included in user DTOs or admin lists.
- [x] JWT `httpOnly`, `SameSite=Lax`, production `Secure`, seven-day expiry, issuer/audience checks, account token-version revocation.
- [x] Double-submit CSRF validation on every non-GET route, plus Origin allow-list checks.
- [x] Credentialed CORS restricted to the request origin or exact configured `APP_ORIGIN`; preflight is also restricted.
- [x] CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, permissions policy, and cross-origin opener policy.
- [x] Atomic database-backed fixed-window limits on registration, login, verification, recovery, search, request creation, response, and reports.
- [x] Authentication, admin role, and resource-ownership checks in server services/routes, not only hidden buttons.
- [x] Active account required for every authenticated request; block/delete revokes sessions.
- [x] Search query deliberately omits phone/email columns and returns an allow-listed DTO.
- [x] Contact reveal requires requester identity + matching donor response + `accepted` status.
- [x] Admin response views do not receive donor phone; only the requester does.
- [x] Donor eligibility, compatibility, availability, verification, account state, and location rechecked when responding.
- [x] Exact RBC compatibility table shared across search, matching, acceptance, UI, and tests.
- [x] Request transition allow-list and expiry check before every response.
- [x] Request-row transaction lock prevents concurrent response over-counting.
- [x] Verification/reset tokens stored hashed, expiring, and consumed with a single atomic update.
- [x] Notification read updates include both notification ID and owner ID in the SQL predicate.
- [x] Per-user active/daily request caps and private suspicious-request reports.
- [x] Admin moderation writes an audit record and cannot target self or another admin through this workflow.
- [x] Account deletion requires password + exact phrase and removes/anonymizes personal data.
- [x] `.env` ignored; `.env.example` documents settings without production credentials.
- [x] Console email/SMS adapters are explicitly labeled; real SMTP/webhook paths use environment configuration.
- [x] Medical disclaimers appear in registration, donor profile, request creation/detail, home, and safety content.

## Production responsibilities

- [ ] Use a secrets manager for `JWT_SECRET`, database, SMTP, and SMS credentials; rotate them according to policy.
- [ ] Set `DEV_MAILBOX=false` and confirm no verification tokens are returned in public responses.
- [ ] Rotate or disable the seeded demo accounts before storing any real data. The login page hides demo credentials in production builds; only set `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=true` on a disposable demo/staging deployment with no real data.
- [ ] Use production HTTPS and the exact public `APP_ORIGIN`; do not use a wildcard CORS origin.
- [ ] Configure real email and SMS providers, SPF/DKIM/DMARC, delivery logs, retry policy, and provider failure alerts.
- [ ] Put the app behind a trusted proxy that sets forwarding headers; otherwise client-IP limiting depends on direct connection metadata.
- [ ] Add centralized security logs and alerts without recording passwords, OTPs, JWTs, reset tokens, or patient notes.
- [ ] Enable PostgreSQL TLS, backups, point-in-time recovery, migration review, and least-privilege database credentials.
- [ ] Establish an expiry cron if status must change at the exact wall-clock minute even with no traffic. Server reads/responses already expire lazily and safely.
- [ ] Review local health-privacy, medical, consent, retention, and breach-notification law with qualified counsel. This project is software, not legal or clinical certification.
- [ ] Add a staffed abuse-review process, hospital verification process, and emergency escalation wording appropriate to the deployment region.
- [ ] Load-test matching and email fan-out; move large email batches to a durable queue before high-volume use.
- [ ] Consider CAPTCHA or another anti-bot signal on public registration/recovery if abuse appears.
- [ ] Add a Web Application Firewall and distributed edge limits for public deployments; database rate limits remain the authoritative fallback.
- [ ] Run dependency, secret, SAST, and container scans in CI and apply security updates.
- [ ] Test backup restoration and account-deletion/anonymization outcomes on a regular schedule.

## Privacy data map

| Data | Public search | Open request list | Requester after donor accepts | Admin moderation |
|---|---|---|---|---|
| Donor display name | First + last initial | No | Yes | Full account name |
| Blood group/city/PIN | Yes | Request values only | Own response context | Yes |
| Donor birth date/weight/history | No | No | No | Aggregate eligibility only in reports |
| Donor phone/email | Never selected | No | Phone only, per accepted donor | Admin user list for abuse review |
| Requester phone | No | No | Not returned by donor detail | Admin user list for abuse review |
| Password hashes/tokens | No | No | No | No |
| Reports/reporter identity | No | No | No | Privileged moderators |

## Test evidence

Run `npx vitest run`. The current suite has 25 passing tests, including a real database integration path and privacy assertions. Tests are necessary but not a substitute for external penetration testing or clinical governance.
