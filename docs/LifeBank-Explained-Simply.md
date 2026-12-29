# LifeBank — Explained in Simple Words

> A plain-language guide to what LifeBank is, how it works, and what it can and cannot do.
> No technical knowledge needed.

---

## 1. What is LifeBank?

**LifeBank is a website that helps patients find blood donors nearby in an emergency — while keeping donors' phone numbers private.**

Think of it as a trusted notice board for blood needs. Someone urgently needs blood at a hospital. LifeBank safely alerts only the people who are:

- **Medically eligible to donate right now**, and
- **Whose blood group is actually compatible** with the patient, and
- **In the same city or PIN code** as the hospital.

When a donor says **"Yes, I can donate"**, only then does the person who requested blood see that donor's phone number.

LifeBank connects people. It does **not** test blood or give medical clearance. The hospital's blood bank still does the final screening and matching before any transfusion. LifeBank repeats this disclaimer in several places so nobody confuses "eligible on the website" with "medically cleared to donate."

---

## 2. The Problem It Solves

In a blood emergency, families usually do two things: post in WhatsApp groups and call everyone they know. This is slow and chaotic, and it has three big problems:

| Problem | How LifeBank helps |
|---|---|
| Donors' phone numbers get shared publicly and people get spammed | Phone numbers are hidden. They are shown only to the requester, only after the donor accepts |
| Families end up calling donors whose blood group does not match the patient | LifeBank automatically knows which blood groups are compatible |
| Nobody knows if the person can actually donate today | LifeBank checks age, weight and last donation date automatically |
| Fake or spam requests waste donors' time | Every account must verify email and phone, requests have limits, and users can report suspicious requests to admins |

---

## 3. The Big Idea: One Account, Two Ways to Help

There are **not** two separate account types for donors and requesters. Every person has **one account**, and can be both:

- **A requester** — creates a blood request for a patient (maybe a relative or friend in need).
- **A donor** — once they fill in their donor profile, they can be found by searches and receive alerts about nearby requests.

There is also a third role: **Administrator (Admin)**. Admins are trusted moderators who keep the network honest.

So a single person might register to arrange blood for their father today, and later become a donor themselves without creating a new account.

---

## 4. The Journey, Step by Step

### Step 1 — Join and prove who you are

A new person signs up with their name, email, phone number, and a strong password.

Then they **verify two things**:
1. Their **email** — by clicking a link sent to their inbox.
2. Their **phone** — by typing a 6-digit code sent by SMS.

This is the "trust check." It makes the network harder to abuse because every account is tied to a real reachable person. If someone forgets their password, they can reset it through a single-use link that expires in 30 minutes.

> 💡 Locally (for testing), instead of real emails/SMS, the messages appear in the server's terminal, and the test website conveniently shows you the link/code. In a real launch, real email and SMS would be used.

### Step 2 — Build a donor profile (optional at first)

A new user can already create requests right away. But to become a donor, they fill in a **donor profile**:

- Blood group
- Gender
- Date of birth
- Weight
- City and PIN code
- Date of last blood donation (if ever)
- A switch: "I'm available to be contacted"

As they type, LifeBank shows a **live eligibility result**: "Eligible to donate" or "Not eligible yet", with the exact reason and, when relevant, the exact **next date they'll be eligible**.

Someone who is temporarily ineligible (for example, donated 40 days ago) can still **save** their profile. They just won't show up in searches or receive alerts until they're eligible again.

### Step 3 — Search for compatible donors

Anyone can search — by patient's blood group, plus a city or a 6-digit PIN code. There's also a checkbox to include **all medically compatible blood groups**, not just the exact one.

Search results show only:
- First name and last initial (e.g., "Aarav M.")
- Blood group, gender, city, PIN code
- "Eligible & available now"

They **never** show phone numbers, email addresses, birth dates, weights, or donation history. There isn't even a "call" button in search.

### Step 4 — Create a blood request

A verified user creates a request with the patient's details:

- Patient's blood group needed
- How many units (1–20)
- Urgency: **Critical**, **Urgent**, or **Standard**
- Hospital name, address, city and PIN code
- Any optional notes
- How long the request stays active

**How long a request stays open:**

| Urgency | Stays active for |
|---|---|
| Critical | 12 hours |
| Urgent | 36 hours |
| Standard | 96 hours |

The moment a request is created, LifeBank automatically finds all matching donors — compatible blood group, same city or PIN, currently eligible and available — and sends each of them an alert (an in-app notification and an email).

### Step 5 — A donor accepts or declines — privately

When a donor opens the matched request, they can:

- **Accept** — pledging one unit of blood.
- **Decline** — privately. The requester only sees a "declined" status with no contact details.

Before accepting, LifeBank **re-checks everything** at that exact moment: the donor's profile still exists, their eligibility is still valid today, and they are still available. So an old "eligible" label can never cause a wrong match.

If the donor accepts, **only then** does the requester see that donor's phone number — and only on their own request. Other users, the public, and even admins looking at request details do not see it.

A donor can also **withdraw** their acceptance while the request is still open (for example, if they suddenly can't make it). The count then goes back down and the request stays open for someone else.

### Step 6 — Request gets fulfilled and closes

Each acceptance adds one unit. The request automatically becomes **"Fulfilled"** when the number of accepted donors reaches the number of units needed.

The requester (or an admin) can also mark a request **Fulfilled** early, or **Close** it if it's no longer needed. A request that passes its deadline becomes **Expired** automatically — no one can respond to it after that.

The full life of a request is simple:

```
Open  ──►  Fulfilled  ──►  Closed
  │
  ├──────►  Closed
  │
  └──────►  Expired
```

---

## 5. The Medical Rules LifeBank Follows

These are the rules LifeBank automatically checks. They are based on standard whole-blood donation guidance.

### Who can donate?

| Rule | Requirement |
|---|---|
| Age | 18 to 65 years old (inclusive) |
| Weight | 45 kg or more |
| Wait after last whole-blood donation | **90 days for men**, **120 days for women** |

If someone doesn't qualify, LifeBank shows exactly why — e.g., "You can donate again from 30 December 2026" or "A minimum weight of 45 kg is required."

### Who can give blood to whom?

The patient's blood group decides which donor groups are compatible. This is the exact red-blood-cell table LifeBank uses:

| Patient's blood group | Can receive red cells from |
|---|---|
| O− | O− |
| O+ | O−, O+ |
| A− | O−, A− |
| A+ | O−, O+, A−, A+ |
| B− | O−, B− |
| B+ | O−, O+, B−, B+ |
| AB− | O−, A−, B−, AB− |
| AB+ | All eight groups |

In simple terms: **O− is the universal donor** (can help anyone), and **AB+ is the universal recipient** (can receive from anyone). The rest fit in between.

LifeBank uses this same table everywhere — in search, in matching, and again when a donor accepts. There is no way to "skip" the rule.

### What LifeBank is NOT

- It does **not** test anyone's blood.
- It does **not** confirm blood group or cross-match.
- It does **not** declare anyone medically fit.
- It is **not** a replacement for hospital care or emergency services.

> **In a life-threatening emergency, contact the hospital and local emergency services immediately. Do not wait for an online response.**

---

## 6. The Privacy Promise — Who Sees What

This is the heart of LifeBank.

| Information | Public / Search | Requester after donor accepts | Admin |
|---|---|---|---|
| Donor's name | First name + last initial | Full name | Full |
| Blood group, city, PIN | ✅ Shown | ✅ Shown | ✅ |
| Donor's phone number | ❌ Never | ✅ Only for that donor, only on their own request | For moderation only |
| Donor's email | ❌ Never | ❌ Never | For moderation only |
| Date of birth, weight, donation history | ❌ Never | ❌ Never | Eligibility summary only |

Key points in plain words:

- **Search results contain no phone numbers at all.** They are not even fetched from the database for public views.
- **Open requests never show contact details.** Anyone can browse requests, but nobody can call anyone from there.
- **Acceptance is the key that unlocks the phone number.** Only the requester of that specific request sees the phone of the specific donor who accepted it.
- **Notifications and emails never contain phone numbers.** They just say "A donor accepted — open the request to view contact details." This also means if a donor later deletes their account, their number disappears from the live website rather than living forever in someone's inbox.
- **Deleting your account is real.** With your password and the typed phrase "DELETE MY ACCOUNT," LifeBank removes your donor profile, phone, email, notifications and verification tokens, closes your open requests, and wipes your identity from historical records (the records remain but show "Deleted user"). Every signed-in session is ended immediately.

---

## 7. Keeping the Network Honest

Because people's lives may depend on this, LifeBank has several guardrails against misuse:

| Guardrail | What it does |
|---|---|
| **Email + phone verification** | Every account belongs to a reachable person; blocked or deleted accounts can't log in |
| **Request limits** | A user can have at most **3 active requests** at once and create at most **5 new requests per day**; this stops spam floods |
| **Strong passwords** | At least 10 characters with uppercase, lowercase and a number; passwords are scrambled (hashed) so nobody can read them — not even admins |
| **Rate limiting** | Repeated attempts (like guessing passwords or hammering search) are temporarily slowed or stopped |
| **Private reporting** | Any signed-in user can report a suspicious or fake request. Only admins see the report |
| **Admin moderation** | Admins can review reports (uphold or dismiss), close fake requests, and block or restore users — every action is written to a permanent audit log |
| **No self-moderation** | Admins cannot block themselves or other admins, so the moderation system can't be sabotaged from inside |
| **Secure session handling** | Signing out, resetting a password, being blocked, or deleting the account immediately ends all active logins |

---

## 8. A Quick Tour of the Website

Here is what each section of the site is for, in everyday language:

| Page | What it's for |
|---|---|
| **Home** | The welcome page. Big search box ("I need blood"), live numbers (registered donors, eligible donors, open requests, accepted pledges), the compatibility explorer where you can click any blood group and see who can help, and a simple explanation of how it works |
| **Search** | Look for eligible, available donors by blood group + city or PIN. Shows names and locations only — no contacts |
| **Requests** | Browse open blood requests. Tabs: "Network requests" (everyone), "Matched to me" (donors who got alerted), "My requests" (your own) |
| **Request detail** | Full details of one request. Donors can accept or decline here. Requesters see accepted donors' phones here. Signed-in users can report abuse |
| **Create request** | Form to post a new blood need |
| **Register / Sign in** | Account creation and login. When running locally, the login page has a "Fill demo credentials" button for the sample accounts; the live site hides demo credentials (decided 2026-12-29 after the security audit) |
| **Verify** | Finish email and phone verification (with resend buttons) |
| **Forgot / Reset password** | Recover your account with a single-use, 30-minute link |
| **Dashboard** | Your personal home: your donor status card, your requests, the requests matched to you, your notifications, and unread counts |
| **Profile** | Edit your donor profile with a live eligibility preview, see what searchers can see about you, and find the "Delete my account" option |
| **Safety** | Guidance on trust, privacy, medical limits, and what to do before donating |
| **Admin** | Moderator workspace: overview statistics and charts, user management (block/restore), request monitoring, and the fake-request report queue |

---

## 9. What's Already Built

LifeBank is a **complete, working application**, not a mock-up. As described in its documentation:

- ✅ Account registration with email verification, phone OTP, login, logout, forgot/reset password
- ✅ Donor profile with live eligibility calculator
- ✅ Privacy-safe donor search with compatible blood group expansion and pagination
- ✅ Emergency requests with automatic matching, notifications, accept/decline/withdraw
- ✅ Automatic fulfillment, request closing, and automatic expiry
- ✅ Phone-number privacy rules enforced on the server
- ✅ Admin dashboard with statistics, user blocking, report review, and an audit trail
- ✅ Self-service account deletion with anonymization
- ✅ Automated tests: **25 tests** covering the blood compatibility table, eligibility boundaries, privacy decisions, input validation, and a full real-database journey (register → verify → profile → search → match → accept → fulfil → contact reveal → password reset)
- ✅ A local embedded database so it can run on your computer without installing anything extra
- ✅ A demo data seeder with 20+ realistic donors, requests, responses, reports, and an admin account

### Try it right now (on your computer)

1. Run `start-local.cmd` (or `npm run db` then `npm run dev`) inside the project folder.
2. Open **http://localhost:3000**
3. Sign in with the sample accounts:

| Role | Email | Password |
|---|---|---|
| Demo donor + requester | `demo@lifebank.local` | `DemoPass123!` |
| Admin | `admin@lifebank.local` | `AdminPass123!` |
| Other seeded donors | e.g. `aarav@lifebank.local` | `DonorPass123!` |

The demo data includes a **critical O− request in Mumbai** with one accepted donor, plus open, fulfilled, and expired requests in other cities — so you can explore every state immediately.

> ⚠️ The seed script wipes and recreates all data. It refuses to run in production unless explicitly allowed. Never run it against real data.

---

## 10. Before This Could Be Used for Real

The software is ready. What remains is **operational and legal setup**, not coding:

- **Host it** on a reliable server with a real domain (the project is already configured for Vercel; a managed PostgreSQL database like Neon works for the database).
- **Connect real email and SMS** providers so verification links and codes actually reach people.
- **Turn off the developer helpers** (the "local mailbox" that shows codes, and demo credentials). Demo credentials are already hidden in the published version; set real email/SMS delivery so new signups can verify their email and phone.
- **Set proper secrets** for the live environment and use HTTPS.
- **Backups and monitoring** for the database and for email/SMS delivery failures.
- **A staffed moderation process** for reports and a hospital-verification process.
- **Legal review** of health-data privacy rules for your region.
- **Independent security testing** before trusting it with real emergencies.

In short: the engine is built and tested; it still needs fuel, insurance, and a driver's license before it goes on the road.

---

## 11. Plain-Words Glossary

Just a few words you might see in the project's files:

| Term | What it means in everyday language |
|---|---|
| **Account / User** | One registered person with an email and phone |
| **Donor profile** | The extra details (blood group, weight, etc.) that let someone be found as a donor |
| **Eligibility** | Whether someone is medically allowed to donate *today*, based on age, weight and recent donations |
| **Compatible** | A donor's blood group is safe to give to the patient's blood group |
| **Request** | A public call for blood for a patient at a hospital |
| **Match** | A request that fits a donor (right group, right place, eligible) and was sent to them |
| **Response / Pledge** | A donor's answer: accept (one unit) or decline |
| **Fulfilled** | Enough donors accepted to meet the units needed |
| **Expired** | The request's time ran out without being met |
| **Notification** | An in-app alert about a match, acceptance, or status change |
| **Admin / Moderator** | A trusted person who reviews reports and blocks fake accounts |
| **Anonymize** | Remove personal details but keep the record (it shows "Deleted user" instead of your name) |
| **Seed (demo data)** | Sample accounts and requests loaded to demonstrate the app |
| **Hashed password** | A scrambled version of a password that can't be turned back into the original |

---

## 12. In One Sentence

**LifeBank is a safety-first matchmaker between blood donors and patients: it verifies people, checks the medical rules, alerts only compatible nearby donors, and reveals a donor's phone number only when that donor chooses to help.**

---

*This guide describes LifeBank as it exists in the project at `C:\Users\prosi\Downloads\blood-donor-registration-system`. For the technical details, see the project's `README.md` and `docs/SECURITY.md`.*
