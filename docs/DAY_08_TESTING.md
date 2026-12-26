# Day 8 acceptance — real hosted project
Run the isolated database and venue-parser suite with `npm run test:day8`. It applies migrations Days 3–8, tests grants on simulated auth/storage and reruns Day 8. This does not test real hosted Supabase, external Geoapify calls, or network concurrency.

## Places and hosting
- [ ] Existing Day 7 account and draft opens, no empty reviewed venue dropdown; no admin-created venue required.
- [ ] With no provider key, create a draft, enter named staffed public venue, type/locality/address, confirm both agreements and publish.
- [ ] Search existing places; case-insensitive match; select or enter new named place. Corrected city and address appear before joining, map link opens that public place, no GPS request.
- [ ] With server-only Geoapify key, type venue name, select Search maps, inspect matching candidates. Missing key, provider failure, empty results or quota limit do not prevent manual entry. No API key in client data or committed files.
- [ ] Private home/hotel room, contact details, wrong city/type, missing confirmation fail; no automatic claim of venue verification.
- [ ] Existing draft ID and venue rows retained; legacy published plan remains discoverable when eligible. Existing request/chat rules unaffected.
- [ ] Reused place has same ID; users cannot directly write registry; disabled exact/same-area matches rejected.
- [ ] Member reports incorrect/unsafe venue from public plan page. Staff-only report has the reported venue snapshot, not a later plan edit. Staff can disable that venue with a note; future/active plans cancelled; prior history retained. No routine venue maintenance.
- [ ] Nonstaff cannot disable, inspect report evidence or call retired staff venue RPCs.

## Feedback
- [ ] Host creates plan 3–6, two guests accepted, real group check-in during allowed window. Host + guests check in; then check out. Expected end passes. From My plans see Leave feedback; one submission per arrived guest. Guests who didn't arrive, outsiders, pending/rejected guests and host cannot submit.
- [ ] One guest leaves after arrival and may still submit after the end. Cancellation doesn't turn feedback into a public rating.
- [ ] Under three guests / two meetups, host's discoverable plan shows new to feedback. After three distinct arrived guest ratings over two completed non-cancelled plans, show rounded guest-weighted aggregate. No reviewer names or individual answers.
- [ ] Two guests with safety concerns within 90 days create aggregate staff signal; no automatic penalty. Explicit incident reports still work. Direct table SELECTs and writes fail for authenticated and anon.
- [ ] No review after 14 days; pre-Day 8 already-checked-out records cannot be inferred to have arrived. Cron deletes feedback older than 365 days.

## Appeals and operations
- [ ] Restrict a test account as staff; access denied but Account access shows appeal form.
- [ ] Submit appeal; only member sees own status and decision note; staff sees queue. Duplicate appeal rejected. No automatic restoration.
- [ ] Staff decides restore or uphold; changes audited; separate newer restriction cannot be restored by old appeal. Restoring still requires email + adult declaration + current photo.
- [ ] No recurring staff approval required. Staff only reviews actual reports, signals and appeals; no guaranteed 24/7 response.
- [ ] Check mobile/desktop, keyboard access, loading/error states, labels, 112 shortcut, /setup Day 8 migration health, npm run build.
- [ ] Confirm both scheduled retention jobs actually run; review privacy/legal terms, backup and incident plan before pilot.
