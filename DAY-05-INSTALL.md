# Day 5 — Hosting + original Noxu theme

Version 0.5.0. Built from the supplied Day 4 full source, for the same development Supabase project. The update archive contains only new and changed source/config/docs/tests. The full archive is a clean copy of the project.

## 1. Update your existing project (Windows)

Stop the dev server with Ctrl+C. Commit or back up your current Day 4 changes first. Extract the **update** ZIP directly into `D:\VS\noxu-life\noxu` (the folder containing package.json), allowing replacement of files. Do not nest the ZIP inside a second project folder. Keep your existing `.env.local`, `.git`, and Supabase project.

Old Day 2 Motion files are not needed. If still present, remove only this retired component:

```powershell
if (Test-Path 'src/components/landing/MotionStory.tsx') { Remove-Item 'src/components/landing/MotionStory.tsx' }
```

Check Node (22 or later; 24 LTS recommended). Install the locked dependency versions:

```powershell
node -v
npm ci
```

The lockfile is included. PGlite is a **development-only** dependency used for isolated database tests. The app still uses your existing hosted Supabase database; nothing changes in .env.local.

## 2. Apply the Day 5 migration (required)

1. Open the SAME Supabase development project where Day 3 and Day 4 are working.
2. Go to **SQL Editor → New query**.
3. Open `supabase/migrations/20261225_day5.sql` in VS Code.
4. Copy the complete contents to SQL Editor and click Run. The migration uses a transaction, is rerunnable for the Day 4 schema, and preserves prior data. Do not reset your database.
5. If you previously inserted the optional Day 4 sample records, you can run `supabase/day4-remove-fixtures.sql` to remove only those specific labeled test fixtures. This step is optional.

New duration/revision fields, private venue storage, scoped hosting functions and a health marker are added. No changes to Resend or authentication settings are required. No seed events are inserted automatically.

## 3. Start and use

```powershell
npm run dev
```

Visit http://localhost:3000/setup; it should say **Day 5 migration detected**. A health marker only confirms the migration is present.

Log in and navigate to **Hosting → Create a plan**. Fill in title, activity, description, date/time (IST), duration, city, general area, private public-meeting venue, total group size and estimated budget. A draft requires valid plan details but can omit its exact venue. Publish when ready.

- Draft: visible only to the owner in Hosting.
- Published: visible to onboarded members in Explore until start time (subject to city and filters).
- Manage: edit an upcoming published plan or a draft. A published plan cannot become a draft.
- Cancel: confirmation, then permanent cancellation (record retained, not discoverable).
- Past: plans whose start has passed are read-only; no attendance/completion claim.
- Private venue: only available through owner-scoped hosting functions today. Approved guest access is Day 6.
- Public host display name is visible on the published plan detail; email, DOB and private avatar remain hidden.
- Group size includes host. Cost is an estimate, not a payment. Joining, approvals, guest counts, messages and reviews are not implemented yet.

## 4. Verify before push

Stop the dev server, then run in the project folder:

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

The test command covers Day 3, Day 4, Day 5 input and status logic, and isolated PostgreSQL migration / role tests (no external database connection). These local checks do not replace actual Supabase acceptance tests. See docs/DAY_05_TESTING.md.

## 5. Push safely

Use the existing repository. Before committing, verify that only the placeholder environment template is tracked and the local file is ignored:

```powershell
git ls-files | Select-String '\.env'
git check-ignore .env.local
git status
```

If the output shows real credential files tracked, stop and remediate them before proceeding. Never paste keys into chat or commit them. Use the existing .env.local, not .env.example, for your own app configuration.

```powershell
git add -A
git status --short
git diff --cached --stat
git commit -m "Day 5: hosting and original Noxu theme"
git push
```

Review the staged changes first. The Day 3 SMTP docs were rephrased to avoid the previous example-password false positive.

## Full ZIP (only if needed)

Extract the full ZIP to a separate folder, copy your own `.env.local` from the current project locally (do not upload it), run `npm ci`. Do not replace/delete your Git history, or rerun older SQL migrations over Day 5. The full ZIP includes historical migrations for fresh installs but users upgrading Day 4 only run Day 5.
