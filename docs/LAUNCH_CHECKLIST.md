# Launch gate — 30–50 person Tricity pilot

Day 10 completes planned MVP code; owner completes real-service acceptance. Release is for a controlled pilot, not unrestricted public access.

## Security & account setup
- [ ] Separate staging and beta projects; minimal access. MFA for GitHub, Supabase, hosting and email administrators.
- [ ] Review Supabase Security Advisor and Performance Advisor; resolve risky policies and exposed functions, verify using real accounts.
- [ ] Rotate previously exposed SMTP/API secrets. Verify .env.local ignored and untracked; another commit does not remove secrets from history. Revoke/rotate first then follow GitHub sensitive-data cleanup.
- [ ] Supabase Auth: email confirmation on, anonymous accounts off, exact Site URL/redirect URLs, auth rate limits, verified SMTP delivery. Enable available CAPTCHA/bot protection only after integrating and testing it; do not switch it on blindly.
- [ ] Review dependency audit. Baseline CSP disallows objects, framing and production unsafe-eval; Next inline scripts/styles require unsafe-inline in this release. It is defense-in-depth, not XSS proof. Consider per-request nonce CSP later with rendering/auth tests.
- [ ] Actual RLS, Storage, RPC, race and browser tests in DAY_09_TESTING.md and DAY_10_TESTING.md.
- [ ] Private-only Realtime configured; actual WebSocket delivery, typing, unread, revocation, no cross-topic access and fallback tested in real staging sessions.
- [ ] Validate optional provider quota/settings; server-only keys. No paid service required for manual public venue entry.
- [ ] Enable Cron Day 7/8/9/10; verify actual runs and legal holds/backup handling.
- [ ] Review pilot policy text, support address, invite acknowledgement and data handling with qualified Indian counsel. Draft in-app notices are not legal certification.

## Deployment and operations
- [ ] Encrypted owner backup, rehearse restore in separate staging. Database backups do not automatically reconstruct all Storage object files; inventory/backup required objects separately.
- [ ] Hosting environment values; production config/deploy, HTTPS, auth/callbacks, security headers.
- [ ] Audit existing eligible accounts. Enable invite-only before distribution. Send one-time codes individually to trusted adults. Keep count under 50 by limiting invites. A mode switch preserves existing eligible accounts; not a removal mechanism.
- [ ] Confirm staffed public venues, opening hours, costs, accessibility. No personal GPS/one-to-one matching.
- [ ] Confirm real support inbox and actual incident response availability. No 24/7 promises. Pause before leaving availability; review existing events/cancel if necessary.
- [ ] Emergency 112, leave/block/report, human review, fair evidence handling, temporary restriction when warranted, appeal and follow-up. Report is not proof; pause is not emergency monitoring.
- [ ] Recovery rehearsal: code rollback may need compatibility with Day 10 schema. Keep invite/pause/access protection intact. Never rerun old migrations. For DB rollback use rehearsed recovery or forward fix with preservation of new records.

## Day 10 measurement
Aim for 3 small hosted activities, 30–50 invited adults total. Personally vet initial invitees/hosts without adding mandatory daily approvals. Track eligible/admitted accounts, published groups, accepted requests, self-check-ins, feedback, incident response time and repeat participation. Use anonymized aggregates, not personal data spreadsheets. Interview women and other participants before enabling new matching modes. Pause for serious gaps or unresolved incidents. Review demand and costs before monetization; do not charge for safety.
