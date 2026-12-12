# Day 1 delivery manifest

Complete fresh project, not an overlay for the old repository. No files from Noxu-Life are overwritten. All paths are relative to the new `noxu` directory.

- `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `next-env.d.ts`: framework configuration.
- `.gitignore`, `.env.example`: private environment hygiene.
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`: editorial concept homepage.
- `src/app/setup/page.tsx`, `supabase/day1-health.sql`: read-only connectivity test.
- `README.md`, `docs/`: setup, project decisions and validation templates.

Dependency registry unavailable in the generation environment (DNS EAI_AGAIN). No package-lock is supplied; create it locally with npm install. Build, lint, browser rendering and live connection have not been verified. Do not deploy the concept page as a live service.
