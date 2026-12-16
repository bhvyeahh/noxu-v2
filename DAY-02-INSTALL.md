# Noxu Day 2 — Installation

This ZIP is a patch for the Day 1 Noxu project, not a complete repository. Do not extract over the original Noxu-Life project. Your current working project is D:\VS\noxu-life\noxu.

1. Stop npm run dev with Ctrl+C. Back up or commit your current Day 1 files first. Do not commit .env.local.
2. Extract the ZIP to a temporary folder. Copy the contents (src, docs, DAY-02-INSTALL.md) into D:\VS\noxu-life\noxu. Merge folders; replace the three existing app files when Windows asks. Do not delete the entire src folder. If you see a second src nested under src, correct the extraction location.
3. Do not run create-next-app, npm install or SQL. No dependency, config, credential or database changes are required.
4. In the existing project terminal, run npm run dev. Open http://localhost:3000 and http://localhost:3000/setup.
5. Try filtering activities, preference preview and FAQ. Check a mobile viewport. The preference preview is not real registration; it does not collect data.
6. Stop dev server; npm run lint; npm run typecheck; npm run build. Report errors before committing.

Files replaced: src/app/page.tsx, src/app/layout.tsx, src/app/globals.css.
Files added: src/app/icon.svg, src/components/landing/content.ts, PlanExplorer.tsx, InterestPreview.tsx, docs/DAY_02.md, DAY-02-INSTALL.md.
Files untouched: .env.local, package.json, package-lock.json, postcss.config.mjs, src/app/setup/page.tsx, supabase/day1-health.sql, all Day 1 docs and original repository.

Rollback: restore the three replaced files from your Day 1 backup or Git checkpoint and delete only the new files listed above. No DB rollback required.
