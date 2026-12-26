# Day 6 — Activity-first private beta

**Historical migration note:** Day 7 removed routine account approval; Day 8 removed the manual venue catalogue. If installing Day 9, use DAY-09-INSTALL.md and use the Day 6 bootstrap SQL only if the staff role is absent. The old Members/venues approval steps below do not apply to the current release.

Version **0.6.0**. This is the Day 5 upgrade, not another rebuild. Existing auth, profile, waitlist, discovery, hosting and black/burnt-orange/sand design are preserved.

**Important:** This migration closes participation to manually approved adults (maximum 50 approved accounts). Old future published plans become drafts until their hosts re-publish them using a reviewed venue, group capacity of 3–6 and the new safety rules. Existing accounts, draft/history records and saved plans are preserved. No venues, moderators, or members are automatically approved. Use your development Supabase project and back up the database before migrating, especially if the project already has real users. Do not reset or delete your database.

## 1. Copy the update (Windows)

Stop the dev server with Ctrl+C. Commit or back up current Day 5 code. Extract **Noxu-Day-06-Update.zip** directly into `D:\VS\noxu-life\noxu`, the folder with package.json. Replace existing files when asked. Keep .env.local, .git and your existing Supabase project. Do not nest the archive in its own directory.

If an obsolete MotionStory.tsx file from the abandoned Day 2 motion version is still in the project, remove only that retired file. No GSAP dependency is required.

```powershell
cd D:\VS\noxu-life\noxu
node -v
npm ci
```

Use Node 22+ (24 LTS recommended). No new paid services, SDKs, API keys, or environment variables are needed.

## 2. Run Day 6 SQL

1. Open your SAME Supabase development project.
2. Go to **SQL Editor → New query**.
3. In VS Code open `supabase/migrations/20261225_day6.sql`. Copy the entire file, paste it into SQL Editor, and Run. It is transactional and has been tested for a rerun. Only run this migration when Days 3–5 are already installed.
4. Confirm success. Do not paste actual Auth or SMTP credentials into SQL source files or Git.

This adds the beta gate, venue registry, join transactions, scoped Safety Mode, reports, block relations, staff role and audit records. It replaces the Day 5 discovery policy. It does not install a real-time safety service.

## 3. Make yourself the first moderator

Start the app:

```powershell
npm run dev
```

Visit http://localhost:3000/setup; check the Day 6 migration indicator. Log in with your own existing account and complete your profile. Upload a genuine photo at /profile if not already present. The app will send unapproved users to /beta; that is expected.

1. In Supabase Dashboard open **Authentication → Users**; locate your own email and copy its exact User UID (UUID, NOT an API key).
2. Open `supabase/day6-bootstrap-staff.sql`. Copy the query into a NEW SQL Editor query. In SQL Editor only, replace the all-zero UUID with your actual UID and Run. No actual UID needs to be pasted in chat or committed. This creates staff membership only if that profile exists. It does not grant automatic beta approval.
3. Visit http://localhost:3000/admin?tab=members in your signed-in browser. Find your own account by email. Review your profile/photo, tick the manual review confirmation and click Approve / restore access.
4. If the account is not eligible, confirm its email, adult profile and photo. The moderator role is not obtainable from a profile edit or client request.
5. Visit /admin?tab=venues. Add one REAL staffed, public, non-bar venue after personally checking opening hours and suitability for a group. Do not use homes, imaginary businesses or isolated meetup points. Record its exact public business address and locality. Tick the review checkbox.

Repeat member approval with two separate invited adult test accounts, each with a confirmed email, completed profile and uploaded photo. Sign them in using separate browser profiles or incognito contexts. For private testing, test venues must not mislead real users. Remove/disable them before admitting real beta participants. The app requires at least three people including the host so two accounts alone are not sufficient to test readiness.

## 4. Test the product flow

- Host: /host → Create plan → select a reviewed venue, date, time, activity, budget and total capacity (3–6 including you). The beta only permits meetings fully within 08:00–21:00 IST, 15–180 minutes long. Confirm the rules and publish.
- Guests: /explore → plan detail. See the public venue before committing; read rules, request to join. A request is not guaranteed a place.
- Host: Hosting → open plan → accept or reject requests. Accept both guests; only then is a 3-person group ready. Pending/accepted requests lock plan edits; cancel and create a new plan to change details.
- Guest: /my-plans → open plan → Safety Mode. Share plan text with a trusted contact manually; optional self-check-ins within the allowed window. Do not use the check-in to assume somebody is safe. No GPS, automatic text or alert is sent.
- Test withdrawing, host cancelling, capacity, confidential reporting and blocking. A block removes affected shared active participation and suppresses discovery between blocked host/guest combinations. Report & block is available together; a report alone does not automatically prove misconduct or contact authorities. Staff can review at /admin?tab=reports, restrict access when warranted and record a note. A disabled venue cancels affected active plans.
- /safety explains rules, report history, block settings and emergency contact. In immediate danger, call 112 (India); Noxu does not dispatch help.

See [docs/DAY_06_TESTING.md](docs/DAY_06_TESTING.md) for the acceptance checklist.

## 5. Validate before pushing

Stop the development server, then run in the project root:

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

The SQL tests run locally using PGlite and simulated Auth/storage roles; they don't contact your hosted database. Perform the live three-account acceptance checklist yourself after installing.

Git safety (especially after the earlier SMTP warning):

```powershell
git ls-files | Select-String '\.env'
git check-ignore .env.local
git status --short
git diff --stat
```

Only .env.example should be tracked, with placeholders. If real credentials were exposed, revoke/rotate them at the provider, then remediate the repository history. Never paste SMTP passwords, Supabase secret/service-role keys or real staff bootstrap IDs into Git.

```powershell
git add -A
git diff --cached --stat
git status --short
git commit -m "Day 6: activity-first participation and safety"
git push
```

For a fresh installation only, extract the full archive to a separate folder, configure its local .env.local and follow README for migration order. Do not delete your original Git repo or rerun earlier migrations on the live Day 5 project.

## Boundaries

The participation gate is manual/invite-only, not an invite-code registration gate: visitors may create accounts, but pending accounts cannot discover, host or join live plans. Confirmed email, self-declared adult DOB and photo presence do not establish identity. Staff must verify invitation, genuine photo, age and appropriateness offline before approval. No phone OTP, ID verification, chat, automated missed-check-in alert, women-only membership gate, public reputation, payments or one-to-one matching has been added. See docs/SAFETY_ROADMAP.md. Do not open public participation until the operational and legal gates are satisfied.
