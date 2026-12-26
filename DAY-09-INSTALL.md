# Noxu Day 9 — controlled pilot readiness (0.9.0)

Use the Update ZIP for an existing Day 8 installation, or Full for a clean source copy. The database is upgraded in place. Do not reset Supabase, create a new database solely for Day 9, rerun older SQL migrations or overwrite your existing .env.local.

## 1. Stop the dev server and back up
Stop npm run dev with Ctrl+C. Save your working Day 8 code after verifying no secrets are staged. Take a database backup with the Supabase owner tools and confirm how to restore it. Keep any backup out of Git (it contains private data).

## 2. Extract
Extract the ZIP to a temporary folder. Copy its contents, including src, supabase, tests, scripts, docs, package files and hidden templates/configs, into:

    D:\VS\noxu-life\noxu

Choose Replace when asked. Keep .git and .env.local. Neither ZIP ships them, node_modules or .next. Existing Day 8 files need not be deleted.

## 3. Install and migrate
In PowerShell at the project root:

    npm ci

In the existing Supabase project, open SQL Editor → New query. Open supabase/migrations/20261226_day9.sql in VS Code and copy the full file into the editor. Click Run. It is one transaction, and no old data is reset. If an error occurs, fix it before retrying; do not run only fragments or rerun previous migrations. Rerunning Day 9 alone is supported.

For a real pilot, run these additional scripts separately after enabling Cron if needed:
- supabase/day7-schedule-cleanup.sql
- supabase/day8-schedule-cleanup.sql
- supabase/day9-schedule-cleanup.sql

Verify actual execution history. These jobs are not required for isolated local smoke tests, but retention must be operational before admitting real users. Confirm policies with legal/privacy counsel.

## 4. Keep your environment
Keep the existing hosted HTTPS URL and publishable key. No new paid service/secret key is required to develop Day 9. Add this optional line to .env.local (required for production readiness):

    NOXU_SUPPORT_EMAIL=your-real-organizer-email

Replace with a real monitored inbox. NEXT_PUBLIC_APP_URL must match the browser origin: for local development, http://localhost:3000. GEOAPIFY_API_KEY remains optional and server-only. Never place SMTP, service-role, secret or provider credentials in a public variable or Git.

## 5. Verify
Run in PowerShell:

    npm run lint
    npm run typecheck
    npm test
    npm run build
    npm run check:secrets
    npm run check:launch -- --live
    npm run dev

Open http://localhost:3000/setup. Expect **Supabase connected · Day 9 migration detected**. It is not a complete live acceptance test.

## 6. Staff access and pilot controls
Keep the existing Day 6 staff role. Log in using your staff account:
- http://localhost:3000/admin — reports, members, appeals and trust signals
- http://localhost:3000/admin/pilot — settings, one-time invitations, pause switch
- http://localhost:3000/admin/privacy — exceptional deletion-request queue

If your staff role was never set, follow DAY-06-INSTALL.md and supabase/day6-bootstrap-staff.sql (replace the placeholder with your own Auth user UUID privately in SQL Editor; do not commit the populated script).

Day 9 defaults to **Open development**, so existing eligible accounts need no invitation. For the real pilot choose **Invite-only pilot**, confirm and save. Existing eligible accounts are preserved, so enable BEFORE sharing the site publicly. If unknown accounts already exist, inspect them before enabling. New eligible users need a code (single use, seven days); share privately, one per intended adult. Do not switch an external pilot back to open just to fix one user. Generate a replacement if lost/expired.

Select **Pause publishing, join requests and acceptances** whenever you cannot support new activity. Existing groups are NOT automatically cancelled; follow up on scheduled events and cancel if necessary. Existing chat, leave, cancel and reports remain available.

## 7. User flows
- /beta: email/age/photo checks, invite redemption if enabled, appeals.
- /profile → Privacy & data: download own JSON, view photo, request deletion. A deletion request ends active participation but does not automatically delete the Auth account; owner must complete the process using docs/PRIVACY_OPERATIONS.md.
- /privacy and /terms: pilot notices and rules (owner review required).
- Existing hosts enter public venues without admin approval; group rules remain.

## 8. Acceptance before Day 10
Run docs/LAUNCH_CHECKLIST.md and docs/DAY_09_TESTING.md on your actual Supabase project using separate test accounts. Do not claim public launch readiness from the code alone.
