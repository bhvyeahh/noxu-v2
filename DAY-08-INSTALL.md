# Noxu Day 8 — Public places, trust and appeals (0.8.0)

## What changed

- **No manual venue list**. Hosts search places other hosts have used, optionally search actual map POIs, or enter a named staffed public venue themselves. Publishing requires public-place confirmation and existing group rules but **no staff approval**. Existing venues and draft IDs are retained. The venue tab/add RPC is removed from staff workflow.
- Public venue/address is visible to eligible members before joining; maps link is provided. No coordinates, GPS permissions, residential address search, user-location trails or proximity-to-people. Map results are suggestions, not verified-safe locations. The host checks name, type, public address, city, opening hours and suitability.
- Optional map lookup uses Geoapify Places, with a server-only API key and a bounded Tri-City search. Noxu's saved place search and manual public-place entry work without a key. Map lookup is explicit (button/Enter), not a paid call on each keystroke. 20 calls per user/day and 1,000 shared calls/day UTC, up to ten results per lookup; actual provider credit limits apply. Five unique new places per host in 24 hours, existing places reusable. Attribution is visible.
- Unsafe venue reports from plan details or Safety Mode. Admin can disable a reported venue after review with a note; affected active plans end. Exact and obvious same-name/same-locality attempts to recreate a disabled place are rejected. Text filtering and host declarations are not proof of a venue's safety.
- After-meet feedback: only guests with an accepted request and a self-recorded arrival can review after the expected end, within 14 days. One review per guest/plan, even if guest left afterward. Individual ratings and safety answers are private. Only completed, non-cancelled plan ratings contribute to the host summary; minimum three distinct reviewers across two meetups; each guest is weighted once. No public safety score. Group check-ins are not verified attendance. Separate explicit report for actual incidents. Repeated private concerns (two distinct guests in 90 days) are staff-only, no automatic ban.
- Restricted users can appeal from Account access once per restriction version; staff review only exceptional cases, not routine eligibility. Generic in-app staff/new appeal and member/decision notifications contain no appeal details. The decision is shown only to the member; a stale appeal cannot restore a newer restriction.
- No third-party SMS/identity verification, automatic trusted-contact alerts, women-only circles or 1:1 matching. These require external services or actual co-design and testing. This is a development beta, not production certification.

## Step 1 — Existing Day 7 project

1. In VS Code, stop the running server (Ctrl+C).
2. In PowerShell:
   ```powershell
   cd D:\VS\noxu-life\noxu
   git status
   ```
3. Back up your project or commit existing changes after checking the staged diff contains no credentials. Keep your .env.local, .git and any independent edits. Do not share the .env.local file.
4. Extract **Noxu-Day-08-Update.zip** into D:\VS\noxu-life\noxu. Files are at archive root (package.json, src, supabase, tests). Replace matching files. Do not create another noxu folder. The full ZIP is for a clean copy and includes Day 1–8 source. Do not delete the current database or other files.

## Step 2 — Apply exactly one migration

Open your existing Supabase project → SQL Editor → New query.
Open the local file:

```text
supabase/migrations/20261225_day8.sql
```

Copy the entire SQL into the editor and click Run. Wait for Success. It runs in a transaction. Do not run earlier migrations again or create a new project. Your existing accounts, drafts, existing venue rows, requests, chat, restrictions and reports remain. New venue origin is host-added; historical staff-created rows keep their previous source label. Older unsafe venue reports lack an immutable venue snapshot; only new reports can disable a specific venue through that queue.

Optional for development, required **before real pilot**: enable Cron if needed and run `supabase/day7-schedule-cleanup.sql` (if not already scheduled), then `supabase/day8-schedule-cleanup.sql`. Verify successful scheduled executions. Day 8 deletes feedback and redacts decided appeal details/notes after 365 days, quota counters after a few UTC days; pending appeals remain pending until reviewed; minimal decided appeal metadata remains to enforce one appeal per restriction. Define and review report/audit retention and data rights independently before real deployment.

## Step 3 — Optional live map search (recommended for original-Noxu experience)

This step is **not needed to publish** a named public venue or reuse a place.

1. Visit https://myprojects.geoapify.com/ and sign up / create a project.
2. Create an API key for the Places API. Geoapify currently offers a free 3,000-credit/day plan; check their terms and quotas yourself. Only use an appropriate plan for your deployment. API data coverage is not guaranteed.
3. Put the key at the bottom of your existing private `.env.local`:

   ```dotenv
   GEOAPIFY_API_KEY=your_actual_key_here
   ```

   Never use NEXT_PUBLIC_ for this key. Never put the actual key in .env.example or Git. In deployment set the same variable in the host's server-only environment settings. No additional Google Maps API key is required; the external map link works without it. Restart after changing environment variables.

4. Host form → choose city → type a public place name → Search maps. Select a matching suggestion; review/correct place fields, confirm public access and host agreement, publish. No result? Look up the venue on the linked map and fill in the public-place name/address/category yourself, then publish. Noxu sends only your explicit named-place search to the provider, not your profile or GPS.

Official docs: https://apidocs.geoapify.com/docs/places/ ; https://www.geoapify.com/pricing/.

## Step 4 — Run and verify locally

Use Node 22+ (24 LTS recommended). At the existing project root:

```powershell
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
npm run dev
```

Visit http://localhost:3000/setup → **Supabase connected · Day 8 migration detected**.

## Step 5 — Publish your existing draft

1. Click Hosting → Drafts → your existing plan.
2. Choose correct city (e.g. Mohali for a venue there, not Chandigarh by default).
3. Choose an activity that matches the event (Music for concerts); search places or enter the named public venue, type, locality and public address.
4. Verify venue matches the actual event, is open/staffed and appropriate for the full meetup. For a concert confirm ticket arrangements and expected duration separately; Noxu does not sell tickets.
5. Check both public venue confirmation and host meetup agreement.
6. Click Publish plan. It must finish by 9 PM IST and include 3–6 people. No admin visit required.
7. Open Explore (another eligible account), verify actual public venue and group request button.
8. Verify a new user can enter without manual approval after email + adult profile + photo.

Staff page: http://localhost:3000/admin (existing authorized staff account only). Tabs are Reports, Members, Appeals, Trust signals. No Venues tab and no routine approval queue. To disable a venue, investigate an actual unsafe venue report first, then use the incident's disable action.

Follow docs/DAY_08_TESTING.md for the multi-account feedback and appeal verification. In particular, a user must use the arrival button during an eligible meetup; after the expected end visit My plans → Leave feedback. Historical check-outs without an original arrival timestamp cannot be assumed attended.

## Step 6 — Push only after testing

```powershell
git status
git add .
git diff --cached --stat
git diff --cached --name-only
```

Inspect staged files. Do not commit .env.local, SMTP credentials, provider secrets, node_modules, or .next. If a real secret has already been exposed, revoke/rotate it at its provider and remove it from history if necessary. Once correct:

```powershell
git commit -m "Day 8: self-service public venues and meetup trust"
git push
```

## What was tested here

Local lint, TypeScript, Next production build and isolated PGlite migration/regression tests (mock auth/storage) are delivered with the archive. The app is not connected to your real Supabase project from here; verify the steps above, live map suggestions with your key, real multi-user flows, Cron and security readiness before inviting real users.
