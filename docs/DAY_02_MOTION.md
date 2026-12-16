# Day 2 revision — Motion-led landing

## Direction
User rejected the previous text-heavy layout and example card grid. Use a short, cinematic, scroll-driven product demonstration. Preserve original Noxu's headline, activity-first discovery, small groups, host approval, private chats, venue privacy and post-event feedback. Maintain the Tri-City-first strategy and free ordinary plans; paid curated experiences can be tested independently of the application. The landing is deliberately not a pricing page.

## Four chapters
1. Discover: illustrated nearby map, coffee plan, subtle map zoom and selected pin emphasis.
2. Join: plan detail, automatic request-button press, sliding request form, submit press and accepted state.
3. Connect: messages appear sequentially; meeting point is shared with accepted members.
4. Meet: completion, five-point rating, feedback submission and acknowledgement.

A short safety section lists proposed verification, host approvals, public meeting places, reporting and blocking. Early access is labeled coming soon. No false signup confirmations or fabricated live activity. All demo visuals are marked illustrative and hidden from screen readers, with concise accessible chapter copy describing the flow. Anchor links are real; mock controls are visual rather than interactive. The static map is an invented schematic and must not be used for navigation.

## Implementation
Use GSAP 3 and ScrollTrigger with one scrubbed timeline (https://gsap.com/docs/v3/Plugins/ScrollTrigger/). Native scroll is preserved: no scroll hijacking, global wheel handler, smooth-scroll engine, paid plugin or animation loop. CSS sticky stage on supported viewports. matchMedia scopes and reverts the animations and removes the animated class on cleanup. Narrow short screens and reduced-motion settings retain the four normal-flow chapters. Global design tokens use paper, ink, warm terracotta and sage. System fonts only; no network imagery, gradients or decorative AI-style icons. Keep Day 1 /setup and the health SQL intact.

## Verification and acceptance
Static TSX transpilation passed. Chromium static render checks at 1440x900, 1920x1080, 1024x768, 768x1024, 390x844, 360x760 and 320x640 for each chapter found no horizontal document overflow, chapter/visual overlap on mobile or clipping of tested demo controls. These are static checks, not proof of GSAP runtime or React hydration. Registry unavailable (EAI_AGAIN); full Next.js lint/typecheck/build and actual timeline playback require local test.

Locally test: start at top, scroll through all four scenes (press and form should precede accepted state; chat bubbles should arrive in order; feedback acknowledgement after submit); reverse scroll; reload mid-page; resize or rotate phone; test OS reduced-motion; verify header and skip links; check short-height layout; verify /setup; lint/typecheck/build. Test both desktop and touch. Report issues rather than treating animation as verified. If scrolling feels too long, tune the .is-animated height and timeline scrub; no architecture changes needed.

Day 3: actual database migrations and RLS, auth, profile onboarding, real early access. Do not treat demonstration as delivered features. The existing Day 2 documentation describes the earlier design; this revision supersedes its landing implementation only.
