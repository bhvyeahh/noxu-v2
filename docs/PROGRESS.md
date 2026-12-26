# Progress log

Day 1 delivered: starter source, concept homepage, development-only Supabase connectivity check, environment template, charter/design/architecture/data/business docs, validation templates.

Pending local verification: npm install and lockfile, dev page, mobile check, SQL health function, lint, typecheck, build, git commit. No live accounts or DB configured by assistant. No app auth, events, waitlist writes, messaging or payments. No deployment. Old project unchanged.

Next: send local verification results and feedback on visual direction (no credentials). Day 2 refines landing/design and plans waitlist; Day 3 implements auth and real data. Record changes and issues below.

## Day 2 — Dark Edition
The landing page has been redesigned in dark theme; the previous scroll-driven demo is superseded. Local click-through preview is implemented. Static layouts and TSX syntax checked. Local lint, typecheck, build and interaction testing remain pending. Supabase Day 1 setup remains unchanged. Next: Day 3 secure authentication and application schema.

## Day 3 — Authentication and onboarding (code delivered; local acceptance pending)
- Server-side Supabase Auth with cookie refresh, login, register, email verification, password recovery, logout, optional Google PKCE.
- Private profiles, adult-only self-reported DOB, city, interests, availability, optional bio, owner-only avatar storage, verified early-access opt-in/out.
- Protected onboarding, profile and Explore routes; Explore intentionally has no live activities until Day 4/5.
- Existing dark landing preserved with real account CTAs; demo remains explicitly fictional.
- Run migration and configure email templates/SMTP. See DAY-03-INSTALL.md and docs/DAY_03_TESTING.md. Pending local build and multi-user tests.

## Day 4
Day 3 sign-in/profile reported working by founder. Day 4 source delivered: session-aware home, protected discovery, details and saved plans. Local migration, runtime and policy checks pending.

## Day 5
Founder confirmed Days 1–4 complete. Restored original black, burnt-orange and sand palette; added owner-only Hosting dashboard, draft/publish/edit/cancel, IST validation, group/budget/duration, private exact meeting venue, safe host display name, and public Explore integration. Included migration, pinned dependency lock, regression tests and Windows update guide. Local acceptance on the actual Supabase project remains required.

## Day 6
Group-first participation at public reviewed venues, 3–6 people, private manual approval (50 approved accounts maximum), verified-email adult-profile/photo gate, join and host approval, Safety Mode, blocks and reports, and staff operations delivered. Existing future live plans become drafts to meet the new constraints. No personal GPS, no DMs, no automatic safety alerts or identity verification. Local SQL role tests passed; real Supabase multi-account acceptance, legal/privacy review and staff operations still required. See DAY-06-INSTALL.md and SAFETY_ROADMAP.md.

## Day 7
Automatic email-confirmed adult-profile/photo eligibility (explicit restrictions preserved, no approval queue/cap), reusable venues, accepted-group-only text chat, inbox and staff report evidence delivered. Server-checked membership, rate limits, idempotent sends, blocked/restricted/cancelled access loss, expiry and owner-scheduled cleanup. Visible-tab polling, no DMs or push notifications. Actual hosted Supabase tests, daily cleanup job, safety staffing and privacy review remain required before inviting real beta participants.

## Day 8
Founder confirmed Day 7 working after migration. Removed manual venue catalogue from host/staff flow; hosts select or add named public places with explicit consent, optional server-side Geoapify POI search, public maps links, and incident-scoped venue disabling. Self-check-in-based post-meet feedback, privacy-threshold host aggregate, repeated safety feedback signals, and restriction appeals delivered. Day 9 must verify hosted multi-account flows and run security/launch audit; phone/identity verification, women-only circles and automatic contact alerts remain deferred.


## Day 9 — pilot readiness
Optional invite-only cohort admission (one-time hashed codes, expiry, revocation, rate limit), database-enforced pause, bounded self-service export, account deletion requests (immediate participation cancellation, exceptional staff review), privacy/rules pages, session-aware RLS, display-name hardening, launch checks and operational documentation. Development defaults open until staff enable invite-only. No mandatory manual account/venue approvals. Live Supabase, mail/callbacks/Cron, load/concurrency, staff availability, backup/restore, counsel and actual pilot acceptance still require owner action.

## Day 10 — 1.0.0 MVP release candidate
Private per-user Realtime Broadcast invalidation hints (no app data in events); one channel per active app, server-checked message snapshots and ephemeral rate-limited typing. Live unread group/inbox, HTTP fallback, hidden-tab refresh, access revocation handling and compact responsive composer. Deployment and hosted acceptance guide. No additional manual approval or paid chat dependency. Pilot settings/data preserved. Actual Realtime/JWT, hosted multi-account tests, SMTP, Cron, backup/restore, qualified policy review and approval for inviting real users remain owner tasks.
