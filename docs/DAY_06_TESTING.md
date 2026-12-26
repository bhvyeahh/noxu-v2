# Day 6 acceptance checklist

Use your development Supabase project. Do not expose actual credentials, record IDs or report details publicly. Start from the Day 5 schema and migrate once. The bundled automated tests run SQL migrations with simulated roles and Auth/storage schemas in PGlite; test the actual hosted environment as well.

## Accounts
Create four different confirmed adult profile accounts (host/moderator plus A, B, C), and a fifth pending account. Upload photos and manually approve the first four. Keep one without approval. Test in separate browser profiles/sessions. Create a real reviewed public venue in the staff UI.

- [ ] Pending account lands on /beta and cannot fetch live plan rows, host or join.
- [ ] User with missing photo cannot be approved; removing photo stops live privileges.
- [ ] Non-staff /admin redirects; non-staff cannot call staff RPCs or read reports/tables directly.
- [ ] Staff role only via trusted SQL owner. Moderator status is independent of beta approval.
- [ ] Legacy future published plan is a draft, not deleted.
- [ ] Host selects actual approved venue, group 3–6, 08:00–21:00 IST contained duration, consents. Invalid size, venue, time and missing consent fail even outside UI.
- [ ] Actual public venue address appears before requesting; no personal GPS/phone/DOB/email is exposed to another member. Check direct table permissions too.
- [ ] Capacity 3 includes host. A/B/C request. A accepts only through host (not by their own RPC); host accepts A and B. Group becomes ready. Third acceptance fails if full, even when submitted concurrently from two host sessions (also test second plan with one remaining place).
- [ ] Reject C; retrying the same plan fails. Guest withdraws; same request cannot be reopened. Host edit after request fails. Cancellation removes plan from Explore and ends active participation.
- [ ] Accepted guest can open Safety Mode, share plain text, check in only in time window, leave. Pending/rejected/non-member cannot open active meetup. Group only ready when 3 approved people remain.
- [ ] Report + block after meeting, report against host/other accepted member, confidential report queue. Report alone does not notify the subject or dispatch help. Check blocked host/guest discovery and join exclusion, and withdrawal from overlapping active group if appropriate. Guest cannot see reports made by others.
- [ ] Staff restricts subject after review, active participation ends immediately, owned upcoming plans cancel. Restriction remains even after unblocking. Staff records review and closes report; can restore after review. Staff disables venue: affected active plans cancelled.
- [ ] 112 shortcut visible and no claim of automatic alert. Do NOT place a test call to emergency services.
- [ ] Sign-out, reload, mobile width, tab navigation, form errors, empty states, keyboard access. /setup reports Day 6 migration.
- [ ] Check account settings, prior waitlist, prior saved plans, and home authentication remain functional.
- [ ] Keep only actual test/approved records; do not expose users to fictional test plans.

Before public deployment: real concurrent database load/retry tests, manual staff operations drill, legal/privacy policies, retention/deletion, appeal avenue and safety pilot feedback. Do not count local automated tests as actual Supabase integration validation.
