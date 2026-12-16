# Day 3 acceptance checks

Run on your Supabase development project. No real customer data. Use two test email accounts (custom SMTP may be necessary). Do not publish test credentials.

| Test | Expected |
|---|---|
| Open /profile, /explore, /onboarding while logged out | Redirect to login |
| Register malformed email or short password | Validation error |
| Register a new eligible email | Verification page; cannot login until email confirmed |
| Open email confirmation link | Shows explicit confirmation button; pressing it verifies and goes to onboarding |
| Open used or invalid confirmation link | Safe error; can request fresh email |
| Login with wrong password | Safe error |
| Try DOB under 18 / invalid city / no interests | Rejected, both UI/server and SQL constraints |
| Complete onboarding | One profile for authenticated account; Explore greets user |
| Upload JPEG/PNG/WebP under 2MB | Avatar appears after save; optional before finishing profile |
| Try SVG or >2MB | Rejected |
| Edit profile, refresh, re-login | Persisted values |
| Join and leave early access | Row appears then disappears in waitlist; no duplicate rows |
| Account B | Cannot see A's private profile, waitlist row or avatar |
| Forgot password | Recovery link -> explicit continue -> new password -> log in again |
| Logout | Protected page inaccessible after logout |
| Google (only if enabled) | OAuth callback completes; onboarding or Explore |
| Mobile/desktop | No horizontal overflow, inputs readable, keyboard focus visible |

SQL optional isolation checks: create two completed profiles and run `supabase/day3-policy-test.sql` in the SQL editor. It uses authenticated role emulation and rolls back. It tests DB read/write isolation for rows plus avatar visibility; still test the live UI and Storage API with two accounts. No service role credentials are used in the app.

## Validation performed in the packaging environment
- TypeScript/TSX parser and pure validation regression tests; see delivery log.
- No live Supabase access, no npm install or real Next.js build available in the packaging environment. Email sending, PKCE, server actions, RLS and storage need local integration tests before release.

## Public release blockers
- Private beta only. Final privacy/terms, data deletion/export, moderation and safety review, CAPTCHA/rate limits, deployment origin/HTTPS and SMTP deliverability need review. Photos are private, but future public profiles must use separate carefully scoped projections; never grant all-profile read access to DOB or email. Remove associated avatar on account deletion; deletion workflow is not implemented in Day 3. No payment processing or automated marketing email is implemented. The early-access list stores an explicit opt-in, not delivery of updates.
