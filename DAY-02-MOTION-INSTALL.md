# Noxu Day 2 — Motion edition

Replaces the earlier Day 2 landing page, not Day 1 infrastructure. Use this overlay in the existing project at `D:\VS\noxu-life\noxu` (the directory containing package.json). Do not extract to a nested folder or delete your existing src folder.

1. Stop the dev server (Ctrl+C). Optionally commit your current work as a checkpoint.
2. Extract this archive into the project root; merge directories and overwrite the matching files. The included files are complete replacements.
3. Run `npm install gsap@^3.13.0` inside the existing project. This updates your own package.json and lockfile. Do not replace them.
4. Run `npm run dev` and open http://localhost:3000. Scroll down and back up. At desktop and taller phone sizes the four-stage storyboard stays in view and changes with scroll progress. Smaller/shorter screens or reduced-motion settings show the same scenes stacked.
5. Check http://localhost:3000/setup still reports Supabase connected. No SQL or .env changes.
6. Stop the server and run `npm run lint`, `npm run typecheck`, `npm run build` and `npm audit`. Do not run `npm audit fix --force` automatically.
7. After passing, commit: `git add .` then `git commit -m "Day 2: Scroll-driven Noxu product story"`.

## Files
- src/app/page.tsx — landing, safety and final section.
- src/app/globals.css — complete responsive styles (also preserves /setup styling).
- src/app/layout.tsx, src/app/icon.svg — existing Day 2 metadata and icon, included for convenience.
- src/components/landing/MotionStory.tsx — four product scenes and reversible GSAP ScrollTrigger timeline.
- docs/DAY_02_MOTION.md — decisions, scope, testing and next steps.

The earlier Day 2 components InterestPreview.tsx, PlanExplorer.tsx and content.ts are no longer imported. They can remain harmlessly in the project. No need to remove them. Existing database code, .env.local, PostCSS fix and Git history are not overwritten.

## Important
This is a scroll-controlled illustrative walkthrough, not a live map, actual join form, real messages or functioning feedback system. No data is collected. Security features are explicitly proposed, not implemented. Real authentication and database work are Day 3. No Google Maps key, photo assets or paid service is needed for this page.

The npm registry is inaccessible in the authoring environment. The TSX syntax and static layouts have been checked, but the actual GSAP runtime, TypeScript types with dependencies and full Next.js production build must be verified locally. See docs/DAY_02_MOTION.md for acceptance tests.
