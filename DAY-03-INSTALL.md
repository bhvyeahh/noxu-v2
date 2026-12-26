# Noxu — Day 3 install

Base: Day 2 Dark Edition. This ZIP contains code, not credentials. Use the update ZIP on your current folder (`D:\VS\noxu-life\noxu`). Keep a backup or commit before extracting. Extract into the folder containing package.json; merge, replace matching files. The full ZIP is for a clean separate folder, and needs your existing `.env.local` copied privately. Never overwrite a live environment with `.env.example`.

## 1. Install

Stop `npm run dev`. Run `npm install`. This installs `@supabase/ssr`, `@supabase/supabase-js` and `server-only` and refreshes your lockfile. Node 22+ (24 LTS recommended). If you used earlier Motion Edition, the old unused MotionStory file may remain; remove only `src/components/landing/MotionStory.tsx` if present, since GSAP is no longer a dependency. Other obsolete landing components may be retained if they compile; they are not imported by the Dark Edition. Do not remove `src/app/setup` or `.env.local`.

## 2. Existing environment (already configured)

Keep your existing `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
```
The last setting is optional. No secret/service-role key required. RESEND_API_KEY may stay blank: SMTP is configured in Supabase, not the application. Set the app URL to your actual HTTPS origin for deployment. If Next uses port 3001 instead, either stop the other server so 3000 is available, or update the app URL and Supabase URLs together.

## 3. Run SQL (required, once)

Supabase Dashboard > noxu-development > SQL Editor > New query. Open `supabase/migrations/20261216_day3.sql` in VS Code, copy the entire file, paste and click Run. It creates `profiles`, `waitlist`, the private `noxu-avatars` bucket, grants, owner-only row policies, and a health function. It is transactional and rerunnable for this schema; it does not drop user tables or alter Day 1's health function. If you independently created conflicting tables/policies, stop and review instead of dropping data.

## 4. Configure authentication (required)

Supabase Dashboard > Authentication > URL Configuration:
- Site URL: `http://localhost:3000` (development project only)
- Redirect URLs: add `http://localhost:3000/auth/callback`
- Email provider: enabled, allow email signup, Confirm email ON, minimum password length 10 (or stronger). Disable anonymous sign-ins. No phone provider needed.
- Authentication > Email Templates (may be under Emails): replace **Confirm signup** template with contents of `supabase/email-templates/confirm-signup.html`; replace **Reset password** with `supabase/email-templates/reset-password.html`. Save both. The templates point to `/auth/confirm` with token hash and explicit `email` or `recovery` type. The user clicks a confirmation button before the token is consumed (mitigates automatic link scanners). Do not use the old default link templates for these flows. Subject examples: `Confirm your Noxu account` and `Reset your Noxu password`.
- Keep Auth rate limits enabled. Use test accounts only for now. Before public signup, add abuse prevention/CAPTCHA, review legal notices, deletion/retention, moderation and delivery settings.

## 5. Email delivery

Built-in Supabase email is restricted to project team addresses and two emails/hour; use a team email for a quick test, or configure custom SMTP now for external testers. See https://supabase.com/docs/guides/auth/auth-smtp . Do not disable email confirmation just to get around delivery limits.

Resend (https://resend.com/login): verify a sender domain you control (e.g. noxu.life, only if you still own it), using its DNS instructions; create a sending API key. Supabase Authentication > Emails/SMTP Settings > enable custom SMTP:
- Sender name: Noxu
- Sender email: `auth@YOUR_VERIFIED_DOMAIN` (not a literal placeholder)
- Host: `smtp.resend.com`
- Port: `587` (STARTTLS; if UI/provider requires different settings, follow Resend SMTP docs)
- Username: `resend`
- In the SMTP credential field, enter your newly generated sending key directly in the Supabase dashboard. Never put the value in a file or Git.
- Disable email link tracking if enabled; it can interfere with verification links.
Review Authentication > Rate Limits for your testing volume. Save, then test a registration. No need to put the Resend key into source code. Resend may require verified DNS and has usage limits. Docs: https://resend.com/docs/send-with-smtp and https://resend.com/supabase .

## 6. Google sign-in (optional — skip for today's basic flow)

In Google Cloud create an OAuth web client, configure its consent screen/test users, and add the Supabase project's Google provider callback URL as an authorized redirect URI (copy exactly from Supabase Authentication > Providers > Google; typically `https://PROJECT_REF.supabase.co/auth/v1/callback`). Put the Google client ID and secret in the Supabase Google provider settings, enable it, then set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` in `.env.local` and restart. Do not put the Google secret in Next.js. The app handles the PKCE exchange at `/auth/callback`; test with the same browser. If your provider restricts sign-in, keep the feature off. Email login works without Google.

## 7. Run and test

```
npm run dev
```
Visit http://localhost:3000/setup — expect `Supabase connected · Day 3 migration detected`. This verifies only the read-only markers, not authentication. Home now has Get started and Log in. Register, open email, click verify, finish onboarding (18+, city, 1–6 interests), optionally save a photo separately, enter Explore, opt into early access, go to Profile, edit, refresh, log out, log back in. Use two accounts and test password recovery. See `docs/DAY_03_TESTING.md` for details.

Stop dev server before running:
```
npm run test:day3
npm run lint
npm run typecheck
npm run build
npm audit
```
Check output; don't force audit fixes. Commit only after tests pass. Verify `.env.local` is ignored before `git add .`. Day 3 is not a public launch: Explore is an honest empty state, and the landing demonstration is fictional. There are no live plans, paid events, real chat or public profiles yet.

## Troubleshooting

- `Supabase connected · Day 3 migration pending`: run the SQL file on the same Supabase project as `.env.local`.
- Email not sent: check spam, team-email restriction, SMTP configuration, Auth rate limits and provider logs. Do not expose API keys.
- Confirmation opens wrong URL: set Site URL exactly and install both templates above. Request a fresh email.
- Profile save error: verify `profiles` and RLS policies exist, age is 18+, city and interests valid, and user has a verified session.
- Photo upload error: private bucket name `noxu-avatars`; JPEG/PNG/WebP, actual header and MIME must agree, max 2 MB. Photo is optional and saved independently from the profile.
- If authentication package install has a peer dependency error, send the actual terminal output. Do not downgrade Next or use `--force` blindly.
- If the port is occupied, use 3000 consistently (or update app URL and Supabase settings to the actual port).
