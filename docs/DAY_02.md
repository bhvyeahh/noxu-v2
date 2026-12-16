# Day 2 — Landing and design system

## Context and decisions
Day 1 base inspected from Noxu-Day-01.zip; original Noxu-Life.zip inspected for headline and core activity-first ideas. User confirmed development health check returned `noxu-day1-ok` and reported lint warning fixed. Remaining full local build/audit and Git status were not supplied; user says Day 1 work is complete. This is a source-only overlay, not a new project.

Retain the original headline, interest-based plans, local discovery, limited groups, host approvals, private venue details, planned attendance and community feedback. No profile-first swiping. Start with Chandigarh/Mohali/Panchkula/Kharar; concentrate actual beta supply in one locality. Ordinary plans intended to be free, optional hosted experiences can be paid. No payment, actual event listings, auth, real waitlist or personal information collection in Day 2.

## Research notes (checked Dec 13 2026)
- Partiful: https://partiful.com/ — event-first invitations, clear RSVP flow. Inspiration: typographic event cards, no imitation of artwork.
- Timeleft: https://timeleft.com/how-it-works/ — concrete small-group activities, easy explanations. Inspiration: low-pressure examples and a simple journey.
- Weefou: https://www.weefou.com/chandigarh — real local competitor for activity partners. Local intent alone is not unique; test fast, affordable small-group activities.
- SyncTrip: https://synctrip.in/city/chandigarh — existing club events and local paid activities. Test hosted event economics and return visits, not just signup counts.
These sources support product examples, not demand estimates or guarantees of profitability. Local example budgets and group sizes are illustrative and must not be treated as real listings or venue quotes.

## Design system update
Paper #F7F5EE; ink #22221E; accent #A83E23; butter #E6DFAB; sage #DCE0CF; muted #615D54; line #D4CFC3. Display Georgia/Times New Roman; UI Arial/Helvetica. Offline-friendly fonts, no downloads. Use display type for editorial statements only; plain UI typography for labels, controls and details. Revisit licensed fonts and genuine local photographs later; do not embed unverified media or imply pictured people use Noxu. No decorative symbols, generic AI gradients, fabricated metrics, excessive pills, or motion that obstructs interaction. The typographic posters are original CSS/text layouts.

CSS tokens in src/app/globals.css; .shell, .button, .overline, .wordmark, plan cards, forms, FAQ and responsive breakpoints form the initial reusable system. Activity examples, categories and area/time options live in src/components/landing/content.ts. Keyboard focus, native form controls, reduced motion, accessible labels and aria-pressed filters included. No accessibility compliance claims before testing.

## Implementation
- Replace page.tsx, layout.tsx, globals.css.
- Add icon.svg and three landing component files.
- Preserve setup/page.tsx, .env.local, Day 1 SQL, existing package files, lockfile, corrected PostCSS config, Git and dependencies. No new dependencies or SQL.
- Filters show all five examples or the selected category. Native FAQ accordions. Preference preview validates selected values and shows local summary; nothing sent, persisted, or registered. No fabricated confirmation. Next day will add real registration and waitlist persistence.

## Verification
TS/TSX transpilation passed using globally installed TypeScript; static markup rendered using a lightweight test JSX renderer with mocked initial React state. Browser layout checked at 320, 390, 768, 1024, 1440 px widths; no horizontal document overflow. Desktop and mobile first-view screenshots inspected. This is not a running Next.js build; registry access unavailable, so real lint/typecheck/build and hydrated interactions require local verification. Static preview uses approximate Tailwind reset and system fonts; may differ slightly from real browser app. No live DB access performed; /setup code unchanged.

## Acceptance on laptop
1. `npm run dev`, open / and /setup. Health remains connected.
2. All 5 cards shown; choose every category; All plans restores five.
3. Choose area/activity/time; submit; correct preview summary; reset clears choices. No network write.
4. FAQ opens and closes; navigation anchors work; keyboard tab/Enter/Space usable.
5. Check 390px mobile and desktop, no sideways scroll.
6. `npm run lint`, `npm run typecheck`, `npm run build`. Commit after passing.

## Next — Day 3
Supabase Auth, verified email, real waitlist consent and persistence, SQL migrations with RLS, profile onboarding, authorization checks, private storage and email delivery. No production registration before security and abuse protections. Continue real user interviews and test actual paid hosted event interest; prioritize repeat attendance over vanity metrics.
