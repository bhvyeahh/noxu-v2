# Day 9 delivery notes — 0.9.0

## Implemented
- Optional, database-enforced invite-only pilot admission: one-time hashed codes, seven-day expiry, revocation, attempts limited to five per 15 minutes; authorized staff creates codes and controls admission mode. Default remains open for local development and existing eligible accounts remain admitted when transitioning to invite-only.
- An activity pause enforced for publish/join/accept through SQL, reflected in forms. Existing meetups are not cancelled by the pause, so staff must follow through on previously scheduled groups.
- Member-facing privacy data export, account deletion request/withdrawal, staff review queue, privacy notice and rules. No automatic irreversible erasure or false completion promise.
- More restrictive confirmed-session owner policies, staff restriction protection, public display-name contact filtering, baseline CSP/security headers, same-origin POST for optional map provider calls, polling deadlines and targeted indexes.
- Consistent dark profile layout, keyboard skip links, reduced-motion behavior, clearer setup checker, launch config/secret checks, Cron cleanup and operational playbooks.

## Verified in this development environment
- Day 3–8: 407 existing assertions.
- Day 9: 95 isolated database assertions and 28 launch validation assertions.
- Additional 109 Day 8 trust assertions on the upgraded Day 9 database: total 639 across all runs.
- Next.js 16.5.3 production build, lint, typecheck; production dependency audit reported zero known vulnerabilities at time of test. Heuristic source-tree secret scan reported no matches. It is not a historical Git leak scan.
- 8 routes at 1440px, 390px and 320px (24 checks) via browser with simulated session and data: successful renders, zero horizontal overflow, no unhandled JS errors; tested invite acknowledgement, pilot controls, paused publish button, export/withdraw affordances. No real account submissions made. Preview mock code is NOT shipped.

## Still required
Real Supabase RLS/JWT and SMTP/OAuth checks, concurrent acceptance/redemption, live place-provider calls if configured, retention job execution, load test, backup/restore, security advisor, actual organizer response coverage, legal review, production configuration, deploy and real participants. The code and local tests do not establish identity verification, legal compliance or guaranteed safety. There is no live GPS, DM/1:1 matching, 24/7 monitoring, automatic emergency alert or new mandatory per-user/per-venue approval.
