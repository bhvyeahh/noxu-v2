# Deployment

Keep development local until acceptance passes. Cloud resources, secret rotation and deployment are owner actions, not performed by this ZIP.

## Prepare hosting
Choose a plan suitable for intended use; check current limits and terms, especially commercial use. Connect the intended repo. Node 22+, checked-in lockfile, Next.js root where package.json lives, npm ci, npm run build.

Configure environment variables privately in hosting:
- NEXT_PUBLIC_SUPABASE_URL — hosted project URL
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY — publishable only
- NEXT_PUBLIC_APP_URL — exact HTTPS production origin
- NOXU_SUPPORT_EMAIL — real monitored organizer inbox
- GEOAPIFY_API_KEY — optional server-only
- NEXT_PUBLIC_GOOGLE_AUTH_ENABLED — optional; enable only after Google setup

No service role or SMTP password belongs in this repo. SMTP configured in Supabase Auth. Keep preview/development and real beta project configuration separate; never connect random preview URLs to real user data. Changing public variables needs fresh build/deploy.

## Auth, migration and pilot
Fresh real database: Day 1 then Day 3–10 in order (README). Existing Day 9: Day 10 only. Configure private Realtime (public access off), staff and Day 7–10 Cron. Verify the actual private WebSocket + fallback using DAY_10_TESTING.md. Set exact hosted Site URL and permitted email/OAuth callback URLs; remove obsolete production wildcards. Verify register → verify → login, reset, logout, reload session, optional Google using real hosted accounts. Enable invite-only and pause until launch window. Inspect HSTS, noindex and CSP; test browser console for violations. Do not distribute URL beforehand.

## Backups and recovery
Use authorized Supabase owner backup/export tools. Check actually available database backups for your plan and verify Storage files separately. Encrypt and restrict access, define expiration/retention and separately controlled copy. Restore to separate project; test sign-in and data integrity with test accounts. Never commit private data to Git. Rehearse pause → incident remediation → restore or forward fix → resume. Check region, cost and terms directly.

## Official documentation
- https://supabase.com/docs/guides/realtime/broadcast
- https://supabase.com/docs/guides/realtime/authorization
- https://supabase.com/docs/guides/realtime/settings
- https://supabase.com/docs/guides/deployment/going-into-prod
- https://supabase.com/docs/guides/auth/managing-user-data
- https://nextjs.org/docs/app/guides/content-security-policy
- https://vercel.com/docs/environment-variables/managing-environment-variables
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
