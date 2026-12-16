# Noxu — Day 1 foundation

Fresh standalone Next.js project. Extract to a NEW folder, never over Noxu-Life. No live registration, user accounts, events, messaging or payments yet. The homepage is a clearly labeled design concept; the `/setup` route checks Supabase only in development mode.

## Windows PowerShell
1. Install Node.js 24 LTS and Git if required. Open this folder in VS Code.
2. Run `npm install`, then `npm run dev`. Visit http://localhost:3000.
3. Copy `.env.example` to `.env.local` using `Copy-Item .env.example .env.local` (only if the destination does not exist).
4. Create a NEW Supabase development project. In SQL Editor run `supabase/day1-health.sql`. In Connect/API Keys obtain project URL and publishable key; fill `.env.local`. Enable the Data API if disabled. Restart dev server. Visit http://localhost:3000/setup. The page should say Supabase connected.
5. Run `npm run lint`, `npm run typecheck`, `npm run build` separately (stop the dev server first to avoid .next contention). Audit dependencies with `npm audit`; do not automatically force-fix or ignore serious findings.
6. `git init`, `git add .`, `git status` (confirm .env.local not staged), `git commit -m "Day 1: Noxu foundation"`. Commit the generated package-lock.json. Check before pushing to a new private repository.

No credentials should be pasted into chat. Read docs/ for scope, design, data, validation and progress. No MongoDB migration yet; preserve old waitlist privately.

## Verification limits
Source generated and inspected, but dependency installation, runtime rendering and live Supabase checks must be performed locally. Versions use compatible ranges; npm install resolves available releases and produces a lockfile. The visual uses system fonts and original CSS graphics, not external photos. Do not deploy this as an operational service.

## Day 2 Dark Edition
See `DAY-02-DARK-INSTALL.md` for installation and verification. The homepage is a client-side product preview, not the live platform. The earlier Day 2 designs have been superseded.

## Day 3 update
Follow [DAY-03-INSTALL.md](DAY-03-INSTALL.md) for migration, SMTP, email templates and tests. The Dark Edition landing stays intact; real account registration is now wired to Supabase. Do not use earlier Day 2 Motion package over this update.
