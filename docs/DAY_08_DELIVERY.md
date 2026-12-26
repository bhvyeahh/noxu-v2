# Day 8 delivery — 0.8.0
The update ZIP is rooted at the app directory and includes only added/changed tracked source files relative to the Day 7 full ZIP. The full ZIP contains all Days 1–8 source. Neither includes node_modules, .next, environment secrets, build caches, temporary preview routes or .git. Keep your own .env.local and database.

## Test scope
- 407 automated assertions: 18 account, 18 discovery, 39 hosting, 45 hosting database, 73 safety database, 77 communication database, 109 Day 8 trust database, 28 venue validation.
- Day 8 migration tested after the existing Day 3–7 migration sequence and rerun on the same isolated PostgreSQL schema. Mock auth/storage, no live Supabase credentials.
- Browser preview used actual hosting, feedback and appeal components with mock place results and example data. Desktop 1440px, phone 390px, compact 320px: interactions and no horizontal overflow or uncaught browser page errors. Preview route excluded from package.
- External map service is optional and parser tested with fixtures, not live key/provider requests. Hosted end-to-end Supabase, Cron, real participants, legal/privacy readiness and concurrency/security testing remain for acceptance and Day 9.
- Optional stronger phone/identity verification and women-only circles are deferred pending a viable provider and participant co-design. Self-recorded check-ins/ratings do not prove identity or safety.

Read DAY-08-INSTALL.md before installing. Apply only Day 8 SQL to the existing Day 7 database. Never rerun old migrations over current schema.
