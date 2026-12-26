# Noxu — Activity-first social discovery

A Next.js + Supabase private-beta MVP for Chandigarh, Mohali, Panchkula and Kharar.

**Current release: Day 10 (1.0.0)** — release candidate for a controlled pilot; private realtime group chat, typing, unread updates and mobile improvements.
Original Noxu black / burnt-orange / warm-sand identity.

## Existing Day 9 install
Start with [DAY-10-INSTALL.md](DAY-10-INSTALL.md). Extract into the existing project while preserving .env.local and .git. Apply only Day 10 SQL and configure private Realtime. Existing eligible users remain unlocked in default open development mode. Pilot invitation codes are optional until enabled by staff. No manual venue or member approval.

## Fresh local installation
Use Node 22+ (24 LTS recommended). Copy .env.example to .env.local locally and set the hosted Supabase URL, publishable key, and app URL. Never use a secret or service-role key in client configuration.
Run the following SQL files in order on a NEW development project: supabase/day1-health.sql, migrations/20261216_day3.sql, migrations/20261216_day4.sql, migrations/20261225_day5.sql, migrations/20261225_day6.sql, migrations/20261225_day7.sql, migrations/20261225_day8.sql, migrations/20261226_day9.sql, migrations/20261227_day10.sql (all in supabase/). Follow DAY-03-INSTALL.md to configure authentication and verification emails. No fixtures are inserted automatically.

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

Stop the dev server before production build. /setup checks migration health in development. See docs/DAY_10_TESTING.md and docs/DAY_09_TESTING.md for multi-account testing and cleanup.

## Scope
Real auth, private profiles, approved activity discovery, public venue before commitment, group hosting, join/approval, self-check-in, trusted-contact manual sharing, leave/block/report, staff moderation. Accepted group chat with private Realtime signals, typing, unread indicators, fallback polling and in-app notifications, with message reporting/evidence. Public place search, private check-in-based feedback, limited host aggregates and exception-only appeals. No direct messages, live location, identity verification, automatic emergency alerts or stranger-to-stranger matching. Homepage demo remains illustrative. Day 9 offers invite-only admission, pause controls and self-service privacy requests. This is a deployable MVP release candidate for a controlled pilot, not certification of a live or unrestricted public service. Complete docs/LAUNCH_CHECKLIST.md and docs/DEPLOYMENT.md before real pilot. See docs/SAFETY_ROADMAP.md.
