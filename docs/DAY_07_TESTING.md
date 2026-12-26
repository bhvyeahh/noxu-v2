# Day 7 integration acceptance

Run isolated tests with `npm run test:day7`. It loads Day 3, Day 4, Day 5, Day 6 and Day 7 migrations into local PGlite (simulated Auth and storage). Real concurrent HTTP sessions, hosted Supabase and Cron still need live validation.

## Account access
- [ ] New verified-email adult profile with photo reaches /explore without any administrator action.
- [ ] Existing Day 6 pending account with photo now auto-unlocks; no new approval record.
- [ ] Missing photo goes to actionable /beta; upload and continue automatically.
- [ ] Explicitly restricted user remains restricted; staff can restore eligibility without bypassing current photo/age/email conditions.
- [ ] Non-staff cannot use staff tools or choose their own restriction state.
- [ ] Reusable reviewed venue list remains; no staff per-plan approval.
- [ ] No hard 50-account cap. Public rollout still requires a pilot and capacity review.

## Chat
- [ ] Pending, rejected, unrelated and signed-out users cannot access any chat RPCs or message tables.
- [ ] Host/one accepted guest see waiting; host plus two eligible guests can send.
- [ ] Each accepted guest only sees messages at/after their acceptance; host sees current visible group messages.
- [ ] Text sent by real authenticated actor, never supplied sender ID. Script-looking input renders as text. No URLs/phone/email common formats; length 600 and slow mode 12/minute, 300/day enforced from SQL.
- [ ] Retry identical client nonce; does not create a duplicate.
- [ ] Leaving, blocking, cancellation, venue disable, account restriction or falling below 3 eligible participants denies subsequent reads/writes as applicable.
- [ ] Chat becomes read-only 2h after expected end; no view 24h after expected end. Test time by a short, supervised dev plan, not by manipulating production data.
- [ ] Report another member's visible message; evidence appears only to staff. Report & block applies normal safety rules. Reported message snapshots remain available independently from ordinary-message expiry. After leaving, use the optional plan report attachment; it includes at most ten previously visible messages by the reported member and no unrelated members.
- [ ] New message acknowledgement cannot mark future messages or other inboxes read.

## Inbox / moderation
- [ ] Request, accept, reject, group-ready, withdrawal/removal, cancellation, message and report updates appear only for relevant recipients.
- [ ] Chat notifications coalesce per room. Open an inbox item, mark all read, receive a new message and see the unread badge return.
- [ ] Staff-only report notification reveals no report detail; subject sees no report/reporter notification.
- [ ] Staff report evidence page is protected. Review and restrict where justified. Users can still access their ordinary safety settings/history if restricted.
- [ ] Actual visible-tab chat polling at about 5s and inbox at about 20s. Background tab does not continuously poll. No push/SMS promise.
- [ ] Test phone and keyboard layout, mobile navigation (including Saved), clear empty states, error retry, no horizontal overflow.
- [ ] Cron job is enabled once, scheduled and its actual run history successful. Do not admit real beta users until retention cleanup and staff operating procedures are ready.

See DAY-07-INSTALL.md and SAFETY_ROADMAP.md for scope/limitations.
