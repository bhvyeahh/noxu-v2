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
