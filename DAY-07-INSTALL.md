# Day 7 — Self-service access, group messaging & notifications

Version **0.7.0**. This upgrade builds directly on Day 6. No new paid service, Supabase project, API key or package dependency is required. The supplied ZIP preserves the black, burnt-orange and warm-sand Noxu design.

## What changes immediately

- Confirmed-email adult profile + uploaded photo unlocks access automatically. No manual approval per member, no 50-account database cap. Previously restricted accounts remain restricted. A photo/age declaration is not identity verification.
- Reviewed venues are a reusable catalog. You add each venue once and members independently host plans there. No per-plan staff approval. Existing moderators, users, plans, requests, saved plans and reports are preserved.
- Hosts still accept/reject guest requests. This is an activity organizer's choice, not a founder approval step.
- Group chat opens only with host + at least two eligible accepted guests. It is text-only, no unsolicited DMs, no media or common links/contact identifiers. Group chat closes when cancelled, a user's participation ends, group becomes too small, or the access window expires.
- In-app notifications for requests, decisions, group readiness, new group messages, ended participation, cancellation, and report status. Staff have a private report notification. No email, push, SMS or emergency alerts.
- Staff view explicitly reported or attached message evidence, not an unrestricted chat feed. After leaving, an optional plan report can attach up to ten still-retained messages from the reported person that the reporter previously could see. Reports are reviewed manually when you are available. Do not promise 24/7 coverage.

## 1. Replace files (Windows)

Stop the dev server with Ctrl+C. Back up or commit your current Day 6 code and database.

Extract **Noxu-Day-07-Update.zip** directly into `D:\VS\noxu-life\noxu` (the folder containing package.json, not a newly nested directory). Replace files when prompted. Keep your existing `.env.local` and `.git`.

```powershell
cd D:\VS\noxu-life\noxu
npm ci
```

Node 22+ (24 LTS recommended). Package versions are unchanged.

## 2. Apply one migration

1. Open the SAME Supabase development project.
2. SQL Editor → New query.
3. Open `supabase/migrations/20261225_day7.sql` in VS Code.
4. Copy the full file to SQL Editor and Run. The migration is transactional and rerunnable; do not rerun old Day 6 SQL after it (doing so restores the old approval gate).
5. Start the app with `npm run dev`. Visit http://localhost:3000/setup. It should say **Day 7 migration detected**.

If a new eligible member is sent to /beta, check they confirmed email, completed the adult profile and uploaded a photo. The page lets them upload and continue to Explore directly. If they are explicitly restricted, only a staff member can restore access. There is no pending approval queue.

## 3. One-time staff and venue setup (only if not already done)

Your existing Day 6 staff role is preserved. If you never bootstrapped one, log in and complete your profile, copy your exact UID from Authentication → Users, and run the query from `supabase/day6-bootstrap-staff.sql` after replacing the placeholder in the SQL Editor only.

Open /admin?tab=venues and add a real staffed public venue you have personally checked. Once a venue exists, members reuse it without your involvement. Do not approve fake businesses or private homes. No real venues are seeded automatically. The dashboard is now mainly for reports, restrictions, and maintaining that reusable venue list.

## 4. Automatic cleanup (one-time; before real beta)

The database already denies chat access when its visibility window expires, even without a scheduled cleanup. But old physical rows must also be deleted: ordinary messages and notifications after 30 days, explicitly reported or optionally attached message evidence 90 days after case closure. Unresolved evidence is retained for actual review. The prior general report/audit records are separate; final deletion/grievance policy still needs review.

Go to your Supabase project **Integrations → Cron**, enable Cron if necessary, then run `supabase/day7-schedule-cleanup.sql` in SQL Editor. This creates/updates one daily job. Or create a job named `noxu-day7-retention` with schedule `15 3 * * *` and SQL:

```sql
select noxu_private.prune_day7();
```

Verify the job is scheduled and inspect its run history after the first run. Do not schedule it with a browser key or expose the function publicly. If Cron is unavailable in your development project, execute that SQL manually in SQL Editor; resolve reliable daily cleanup before real beta.

Official guidance: https://supabase.com/docs/guides/cron/quickstart.

## 5. Test with three separate confirmed adult accounts

No manual member approval needed. Each complete account with an uploaded photo should go directly to /explore.
- Host creates a plan for 3–6 people at an existing reviewed venue.
- Two guests request to join. Host sees the request notification in /inbox (bell in app header) and approves them from Hosting.
- Before two guests are accepted, /chat shows a waiting state. After acceptance, the group is ready and /chat opens.
- Send a text message from each account. Another active chat view refreshes roughly every 5 seconds; inbox/bell refresh roughly every 20 seconds while visible. No background push or websocket subscription.
- Try phone numbers, URLs, 600+ characters, repeat sends and attempts by a pending guest. The server/database enforce the limits.
- Open a received message's Report action; submit a reason and description. The moderator sees the private report notification and can open the attached message evidence from /admin. If using Report & Block, the blocker may leave the shared group and access changes automatically.
- Withdraw, remove, restrict, cancel or disable the venue, and confirm the affected user cannot read/send chat. A group smaller than three cannot message.
- Inbox: open an unread item, mark all read, verify notices stay per-account. Group message notices coalesce per group; reading visible chat messages acknowledges them.
- Test using separate browser profiles/incognito windows, mobile viewport and your actual Supabase database. See `docs/DAY_07_TESTING.md`.

## 6. Validate and push

Stop the dev server, then run:

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

Tests use a local in-process PostgreSQL engine with simulated Auth/storage roles. They do not test your hosted Supabase configuration. Validate real multi-account access and Cron before inviting people.

Check for credentials before pushing (especially after the prior SMTP incident):

```powershell
git ls-files | Select-String '\.env'
git check-ignore .env.local
git status --short
git diff --stat
git add -A
git diff --cached --stat
git status --short
git commit -m "Day 7: self-service access, group chat and notifications"
git push
```

Never commit API secrets, SMTP credentials or real account IDs. Keep Git history and the original .env.local. For a **fresh project only**, use the Full ZIP, configure .env.local and follow all migrations in README in order.

## Known boundaries

The automatic gate allows eligible registrations rather than guaranteeing that a person was invited or vetted. Keep this development instance or the initial pilot limited operationally, even though no hard 50-user database cap remains. A confirmed email and photo presence do not prove identity/age. Reviewed venues still require an initial catalog; staff don't review individual plans. Group chat needs a minimum of three eligible accepted people and currently shows the latest 100 visible messages. Chat uses visible-tab polling, not push or persistent background delivery. No automated risk classification, emergency alerts, phone OTP, women-only eligibility, public ratings or payment system. The existing quota/transaction-lock strategy is appropriate only for a small pilot; review throughput, privacy, report retention and staffed operating procedures before public scale.
