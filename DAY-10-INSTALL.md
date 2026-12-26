# Day 10 — Noxu 1.0.0: MVP release candidate

This is the final scheduled development release. Days 1–9 remain intact. Day 10 upgrades group messaging to Supabase Realtime, including typing, live unread markers/inbox, reconnect fallback and a compact mobile conversation. It does **not** create unrestricted DMs, GPS tracking, manual venue approvals or a daily account approval queue.

## 1. Upgrade your existing Windows project

1. In VS Code, stop `npm run dev` with Ctrl+C.
2. Back up the working project and obtain a database/Storage backup using Supabase's owner tools. Never put secrets or private data in a source ZIP or Git.
3. Extract **Noxu-Day-10-Update.zip** into the existing `D:\VS\noxu-life\noxu` directory (the folder containing package.json). Choose **Replace**. Preserve .git and .env.local. The full ZIP is for a fresh source checkout, not necessary for this upgrade.
4. Open a terminal in that directory:

```powershell
cd D:\VS\noxu-life\noxu
npm ci
```

No additional environment variable or paid chat service is required for Day 10. Keep your existing Supabase URL and publishable key.

## 2. Apply only Day 10 SQL

In your existing Supabase project → SQL Editor → New query, paste the entire contents of:

`supabase/migrations/20261227_day10.sql`

Click **Run**. It requires Day 9. The migration is transactional and safe to rerun on the Day 10 schema. It preserves accounts, plans, messages, privacy records and your pilot settings. Do not rerun Day 1–9 on an already migrated project.

### Realtime settings (important)

- Open your Supabase project's **Realtime → Settings**. Ensure Realtime is available and enable private-only channels by turning **Allow public access** OFF. See [official Realtime settings documentation](https://supabase.com/docs/guides/realtime/settings). The project should be dedicated to Noxu; this setting affects the entire project.
- Do NOT add `plan_messages`, profiles, safety reports, inbox or typing tables to the `supabase_realtime` Postgres Changes publication. Day 10 uses private database Broadcast, not raw change subscriptions. The migration creates RLS policies on `realtime.messages`; only the signed-in user's own private topic can be read, not someone else's. Clients cannot send Noxu-topic events.
- Do not add a service-role or secret key to the app. Do not expose the `realtime` or `noxu_private` schema through the Data API.
- Your existing Auth/email/venue settings do not need to change for local development.
- Run `supabase/day10-schedule-cleanup.sql` in SQL Editor to schedule cleanup of expired typing entries. Ensure Day 7, 8 and 9 cleanup jobs are also enabled and running. If Cron is unavailable, execute the owner-only prune functions manually during development; schedule before launch. Typing stops being visible automatically after six seconds even without cleanup.

## 3. Verify

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run check:launch -- --live
npm run dev
```

Visit http://localhost:3000/setup. Expected: **Supabase connected · Day 10 migration detected**. This confirms migration markers, not Realtime connectivity.

Open two independent sessions (normal browser and incognito or different profiles), plus a third confirmed group member. Start with three test accounts, public cafe, and a future plan. Host accepts two guests. Open the same group conversation on two devices or browsers. Status should become **Live updates**. Send a message; the other receives it without refresh, and the recipient sees typing while the other writes. Open /chat and /inbox in separate tabs to check live unread markers. If Realtime cannot connect, chat should show automatic refresh/reconnecting and still fetch authorized messages. See [docs/DAY_10_TESTING.md](docs/DAY_10_TESTING.md) for required negative tests.

## 4. Publish safely

This package is a deployment candidate, not confirmation that your real service has passed testing. Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) and [docs/DAY_10_TESTING.md](docs/DAY_10_TESTING.md). Build and test in staging first.

- Use a hosting plan appropriate to commercial use, import the correct GitHub repo, and use the folder containing package.json as root. Node 22+; use the checked-in lockfile, `npm ci`, `npm run build`.
- Configure in the host's environment-variable UI: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL` (your exact deployed HTTPS origin), `NOXU_SUPPORT_EMAIL` (a real monitored email). Optional server-only Geoapify key and optional Google Auth. Never upload .env.local.
- In Supabase Auth → URL Configuration, set the production Site URL and exact allowed callback URLs; use the existing Day 3 email templates, confirm real email delivery, login, logout and reset. Check real sessions after deployment. Keep staging separate.
- Configure `/admin/pilot` invite-only mode before sharing the URL; audit existing eligible accounts, because they remain admitted. A single one-time invite per new trusted adult is admission, not per-meetup approval. Self-service public venues remain the default. Start with 30–50 adults and staffed time windows. Pause publishing/joining when you cannot oversee the pilot. Existing active plans require separately managing/cancelling as needed.
- Search indexing is deliberately disabled on all routes in this pilot release. The URL can be deployed/shared with invitees; do not index for an unrestricted public launch until safety/legal/operations and access review are completed.
- No automatic push, SMS, emergency dispatch, exact person location, identity verification, payments, women-only matching or unrestricted one-to-one chat. These are not needed for the initial test and must not be advertised as available.

Before pushing, run the secret check and review history (including the previously exposed SMTP credential; rotate/revoke even if removed from source).

```powershell
git status
git check-ignore .env.local
git ls-files .env.local
npm run check:secrets
git add .
git diff --cached --stat
git diff --cached --check
git commit -m "Release Noxu MVP 1.0 - realtime group chat"
git push
```

`git ls-files .env.local` must produce no output. If it lists a file, stop before pushing; untrack it and revoke/rotate any leaked credentials. Review staged files; no credentials, backups, real account data or private logs. The repo must already have the correct remote/upstream (verify with `git remote -v` and `git branch -vv`). In production-configured environment also run `npm run check:launch -- --production --live`.

## Rollback/incident

Use the pilot pause and keep the existing access guard active. Day 9 code can read the extended snapshot shape, but do not roll back the schema by rerunning older migrations. If the Realtime connection fails, normal chat and inbox fallback continue. Prefer a forward fix or rehearsed recovery from backup. Do not admit real users until live tests pass.
