# Day 5 acceptance tests

## Local automation
Run npm run lint, npm run typecheck, npm run test, npm run build.
The test:db script uses in-memory PostgreSQL (PGlite) with a simulated Supabase Auth and storage schema. It executes the real Day 3–5 migrations, reruns Day 5, switches database roles and tests both intended operations and denied direct access. It does not use a service key, network, or your hosted database.

## Hosted Supabase acceptance
Use two verified test accounts A and B with completed profiles and different browser sessions (incognito for B). No real user data. Note the plan UUID for the public detail route.

1. A creates a valid draft without venue. Refresh Hosting; draft is retained. B searches the draft title in Explore with city All Tri-City; no result. B directly opens /explore/<draft-id> and /host/<draft-id>; 404.
2. A edits draft; an invalid or past time, inverted budget or missing venue cannot publish. Add a public venue, publish. Check Hosting and the correct city in Explore.
3. B opens published plan. Only the host display name is shown. B sees title, general area, budget, group limit and duration, NOT private venue, account email, DOB or profile ID. B saves the plan; it appears under Saved.
4. B opens A's /host/<id>; 404. Both edit and cancellation functions must reject foreign owner calls. The isolated SQL role tests cover attempts to bypass the UI.
5. A opens the same plan in two tabs. Save edits from one. Submit the old revision in the other: stale update is rejected. Reopen to get current fields.
6. A edits the title/cost; B refreshes and sees updates. A cancels (checkbox); the plan disappears in B's Explore, its old detail no longer loads, and Saved shows unavailable with remove action. A sees Cancelled and cannot reopen it.
7. A confirms draft discard similarly. A tests Past tab with an actual previously-started test plan (do not change your production clock).
8. A checks phone viewport: creation/edit fields, tab scrolling, navigation, keyboard, error messages. Check /login, /register, /profile, /saved and the account-aware home. Exercise the explicitly labeled sales demo independently.
9. Log out; direct /host, /host/new, /host/<id> require login. Onboarding is required for verified users without profiles.
10. Verify SQL migration health, inspect Supabase logs for errors, then review staged files for secrets.

Known boundaries: privacy checks govern structured venue fields and private profiles; users can still intentionally type sensitive information into public descriptions. The app warns against this; moderation/reporting is scheduled for Day 8. There is no guest joining, attendance, payments, or public launch readiness in Day 5. Basic open-plan cap is 20 per host; drafts require complete basic details and a future date, but not venue.
