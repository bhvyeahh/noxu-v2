# Proposed database model (not installed)

- profiles: auth user id, display name, age eligibility, area, interests, bio, avatar; public-safe subset only. Private eligibility/contact fields isolated.
- plans: host, category, title, description, area, starts_at, ends_at, capacity (guest count), status, optional cost estimate, visibility, created_at; exact venue separately protected.
- plan_requests: unique (plan_id, requester_id), pending/accepted/declined/withdrawn; only host decides, requester withdraws. Transaction enforces capacity and blocks duplicate acceptance.
- plan_members: unique (plan_id,user_id), role, membership state; host membership explicit.
- plan_messages: member-only, author derived from session, created_at, moderation/retention state.
- blocks, reports, moderation_actions: directional block rules, report details restricted to reporter/moderators; moderator role not user-editable.
- attendance, feedback: eligible completed plan members only; unique review per reviewer/subject/plan, no self review, no arbitrary score or auto-punishment.
- notifications: recipient-only access.
- waitlist: consent and source, normalized unique email, private data, rate-limited server write (Day 2/3).
- future experiences, ticket_orders and payment_events: integer INR paise, provider references, verified webhooks, idempotency, refunds; deferred.

RLS tests must prove anonymous access is limited to safe plan summaries, strangers cannot read private venues/messages, participants cannot impersonate, only hosts approve, concurrency cannot exceed capacity, blocked users cannot interact. Migrations and tests are scheduled with each feature. Only day1-health.sql runs today; no tables are created.
