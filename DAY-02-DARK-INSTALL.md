# Noxu — Day 2 Dark Edition

This is the replacement for Day 2 Motion Edition. It is a landing page + interactive client-side demo, not the live social application. Day 3 will add real authentication and application tables.

## Existing Noxu project (recommended)
1. Stop the running Next.js dev server (Ctrl+C).
2. Commit or back up your project, including any local changes you want to retain. Never commit `.env.local`.
3. Extract `Noxu-Day-02-Dark-Update.zip` directly into the directory containing your current `package.json`, for example `D:\VS\noxu-life\noxu`. Merge folders and replace matching files.
4. Run `npm run dev`, visit http://localhost:3000, and try the demo: request to join, send a demo message, rate the host, reset. No extra packages are required.
5. Check http://localhost:3000/setup in development mode. Your existing database and `.env.local` should be unchanged. No new SQL is required.
6. Stop the server, run `npm run lint`, `npm run typecheck`, and `npm run build`. Commit after passing local tests.

The update intentionally does not replace package.json, your lockfile, local credentials, database files, or older documents. The old MotionStory is no longer imported or rendered. You can remove the unused `src/components/landing/MotionStory.tsx` and then uninstall gsap only if no other files depend on it. This cleanup is optional.

## Clean full project (alternative)
1. Extract `Noxu-Day-02-Dark-Full.zip` to a new, empty folder. Its archive root contains `package.json`.
2. Use Node.js 22+ (prefer a supported LTS). Copy your current `.env.local` privately into this new folder; alternatively copy `.env.example` and fill the same existing Supabase values. Do not share keys.
3. Run `npm install`, then `npm run dev`. This full source project is based on the delivered Day 1 archive and includes the corrected PostCSS configuration. It is not a copy of your unshared local edits. No dependencies or lockfile are bundled.
4. Verify the homepage and `/setup`. No new SQL is required if Day 1's health function already exists. For a completely new Supabase project, run `supabase/day1-health.sql` first.
5. Run lint, typecheck and build locally.

## Design
Warm charcoal and cream, muted citrus accent, DM Sans loaded from Google Fonts at runtime with Segoe UI/Arial fallback. There is no build-time font download, no bundled font file and no animation library needed by the new page. Motion consists of short CSS transitions, with reduced-motion support. No live map service is used.

## Demo boundaries
All people, plans, chat and attendance are illustrative. Inputs are local React state, no information is transmitted or saved, and acceptance is simulated. The map is not geographical navigation. Safety features are planned, not verified production protections. No signups or payments are collected yet.

## Verification
TSX transpilation passed; all five demo states were rendered through a static preview harness and checked at 320, 390, 768, 1024 and 1440 pixels. The npm registry is not reachable from the authoring environment, so full Next.js build, ESLint, actual React interaction and external font loading need local verification. Static screenshots use fallback fonts.
