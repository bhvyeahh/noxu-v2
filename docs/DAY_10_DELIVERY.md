# Day 10 delivery — 1.0.0

## Changes
- Private, user-scoped Realtime Broadcast signals; authoritative access-checked reads remain on the server.
- Group chat typing with expiry, live unread conversation markers and notification count, single-flight refresh with a trailing refresh.
- Mobile-sized chat with accessible send, compact composer, reduced-motion typing animation, stable scroll and Jump to latest; desktop Enter sends, Shift+Enter inserts newline. Mobile Enter inserts newline and uses Send.
- No new paid dependencies, no schema reset, no manual venue or daily account approval.
- Migration, typing retention Cron, updated privacy notice, deployment and pilot acceptance guides.

## Automated verification
- ESLint, TypeScript and Next.js production build passed.
- All prior Day 3–9 suites passed (639 assertions, including upgraded Day 8 trust regression); Day 10 adds 70 SQL assertions and 40 validation assertions.
- Browser preview at 1440, 390 and 320 pixels using fictional fixtures and a simulated Realtime subscription: live signal refresh, typing, unread, scroll stability, report dialog, HTTP fallback and membership invalidation; no horizontal overflow or browser page errors; send button above navigation. This is a UI integration test with **mocked** APIs, not real Supabase WebSocket or mobile keyboard testing.
- No matching source-tree secret patterns; this is a heuristic, not Git-history scanning.
- No new dependencies. Run production dependency audit in your environment as part of launch.

## Required owner acceptance
Apply migration and private-only Realtime settings to the actual staging project; complete multi-account, real WebSocket, authorization, Auth/email, backups, retention/Cron, mobile-device, load and pilot operations tests. Release is not deployed by this ZIP. The final choice to admit real users rests on these checks. Keep public indexing disabled for the controlled pilot. A separate launch beyond the pilot needs legal/privacy and safety operations review.
