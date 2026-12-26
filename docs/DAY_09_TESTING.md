# Day 9 acceptance

The automated suite uses isolated PGlite PostgreSQL with simulated auth.uid(), roles and Storage records. It is not a hosted Supabase integration, genuine JWT test, actual SMTP delivery or parallel connection load test. Run on a separate staging project before inviting real adults. Use fictional plans and test accounts. Never share tokens in screenshots, logs or public bug reports.

## Automated checks
- npm run lint
- npm run typecheck
- npm test (all prior validation/database suites, Day 9, and Day 8 trust regression on upgraded schema)
- npm run build
- npm run check:secrets (heuristic; also scan Git history using an approved scanner)
- npm audit --omit=dev (review findings; do not blindly run audit fix --force)
- npm run check:launch -- --live
- Production-configured environment: npm run check:launch -- --production --live

## Hosted test matrix
Use different browser profiles with accounts A (host), B/C (guests), D (uninvited), E (staff) and one restricted account. Confirm real emails and upload test avatars. Check /setup first and enable invite-only before registering D.

| Test | Expected |
| --- | --- |
| A/B/C eligible before enabling invite-only | Retain access, existing meetups survive |
| D verified + photo after enabling | Explore redirects to /beta, no published plan access through Data API |
| D uses invalid/expired/revoked code | Generic error, no admission |
| D submits valid unused code + acknowledgement | Unlock automatically |
| Another account tries same code | Denied |
| Six failed attempts in 15 minutes | Temporarily limited; valid code works after window resets |
| B opens /admin/pilot, /admin/privacy | No staff access |
| Staff pauses | Browse/draft saves work, publish/join/accept disabled; direct RPC denies |
| During pause | Existing chat, reports, emergency help, reject/withdraw/leave/cancel continue |
| Two pending requests race for last seat | Exactly one succeeds; group stays within capacity |
| Two clients redeem same code at once | Exactly one succeeds; near-simultaneous separate sessions |
| B/C access each other's profile/avatar directly | Denied |
| B/C access unjoined chat or after block | Denied or cleared |
| B downloads export | B's own records, not C's private data or staff case notes |
| Signed-out export | 401 with no data; signed-in export private/no-store |
| B requests deletion | Stops new participation and ends current plans/requests; privacy/reporting remain |
| B withdraws before review | Previous participation does not resurrect |
| E reviews deletion | Note visible to member; account remains until owner processes |
| E restricts regular member | Access revoked, chat closed, privacy/report/appeal stay available |
| Restricted staff (owner-only test) | Staff RPCs denied; restore after test |
| Host adds public cafe | No admin approval; publish if group rules/venue consent met |
| Optional map suggestions | Same-origin POST works with key; cross-origin POST 403, key never in browser |
| Feedback and appeals | Retest Day 8 attendance, feedback threshold, restriction appeal |
| Keyboard/mobile | 320, 390, 768 and desktop; skip link, complete forms, no horizontal scroll |
| Cron | Verify history, old invite and expired chat fixture removal |
| Production build | /setup unavailable, noindex, headers, HTTPS, auth/reset and optional Google callbacks |
| Load | 5–10 then 30–50 staging sessions; observe latency, 429/5xx, races, limits |

Critical writes use a transaction advisory lock, suitable for small beta testing, not proof of high-scale throughput. Do not run aggressive load tests against production or external providers. If a test fails, pause, capture redacted reproduction and fix before launch.

## API/RLS verification
Use a staging test user's own short-lived session token in a secure local tool (never copy it into source, screenshots, ChatGPT or Git). Call the Data API with the publishable key and that session; verify another profile cannot be selected, private tables (pilot_invites, pilot_members, privacy_deletion_requests, plan_messages, safety_reports, beta_admins, meetup_feedback) cannot be queried directly, and staff RPCs reject ordinary members. Verify unauthenticated users cannot access protected RPCs. Check that alternate accounts cannot retrieve a fresh signed URL for someone else's avatar; already issued signed URLs remain usable until expiry.

Record each result PASS / FAIL / NOT RUN with redacted evidence. No external pilot until approved.
