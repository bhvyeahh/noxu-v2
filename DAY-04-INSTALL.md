# Noxu Day 4 — Explore

## Existing installation (recommended)
1. Commit or back up Day 3. Stop the Next.js dev server.
2. Extract the Update ZIP into the folder containing package.json. Merge folders and replace files. It does not contain .env.local, package.json, package-lock.json, or .git.
3. In your existing Supabase project SQL Editor, run the entire `supabase/migrations/20261216_day4.sql`. Do not rerun Day 3 or change credentials. If the connection times out, check `select 1;` and the presence of the Day 4 function before retrying.
4. `npm run dev`; open `/setup` (development only). The Day 4 marker should be present.
5. Open `/`, log in, complete onboarding if required, return to `/` through the Home/About Noxu link. CTA must say Open Noxu rather than Get started. Direct `/login` and `/register` redirect signed-in users. Log out and revisit `/`; guest links return.
6. Explore starts empty until published records exist. Optional: run `supabase/day4-dev-fixtures.sql` on the development database only to create three visibly labeled TEST records. Select All Tri-City to view all, then try filters, details, saving/removing, refresh, another account and `/saved`. Run `supabase/day4-remove-fixtures.sql` afterward. Never present fixtures as real events.
7. Stop dev and run `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:day3`, `node tests/discovery-validation.cjs`. Check git status; commit when tests pass.

## Full archive
For a fresh copy, extract into a separate directory, run `npm install`, configure `.env.local` with your existing project URL and publishable key, and follow the same Day 4 SQL step. Day 1 and Day 3 migrations are already installed on your existing database. If using a genuinely new database, follow the Day 1 and Day 3 instructions first, including email templates. Do not overwrite a working local environment. The complete archive excludes `.git`, credentials and installed dependencies.

## Scope
Discovery is real, authenticated, and queries published future plans. City defaults to profile city; filters use IST and title search. Plan hosting, joining, actual availability, host identity display, maps, messaging and payments are not enabled in Day 4. Only the SQL administrator can add plans; Day 5 will add secure host actions. The Day 3 early-access preference remains available. Existing private profiles and avatars remain private.

## Security verification (local)
Use two confirmed accounts with completed profiles. Save a fixture with A; B must not see A's bookmarks. A direct request as a signed-in user must not be able to insert or edit plans or select host_id. Anonymous sessions must not see plans. Verify drafts, cancelled and past plans are invisible, and saved records become removable placeholders when the plan expires. The migration does not expose exact venue details, private profiles or email addresses. Avoid entering exact addresses in public descriptions. SQL health checks only verify marker functions, not every policy.

## Verification limits
Pure date/filter validation and syntax checks were run in the delivery environment. The actual Next.js dependency-aware build, browser and live Supabase tests must run locally. No new dependencies are required for an existing Day 3 install.
