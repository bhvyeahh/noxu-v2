# Day 10 acceptance — live group messaging and deployment

## Automated vs real-service verification

Run `npm run test:day10` for private-topic SQL authorization, no direct table access, recipient fanout, typing eligibility/expiry/throttle, idempotency, unread isolation, membership removal, retention and simulated Broadcast outage. The suite uses isolated PGlite with mocked Auth, Storage, `realtime.send` and `realtime.topic`; it demonstrates SQL behaviors, not actual Supabase Realtime delivery, WebSocket authentication, RLS under the hosted Realtime service, network latency or multi-connection load. `npm test` retains Days 3–9 checks. Complete the live acceptance matrix below in staging. Record PASS, FAIL or NOT RUN.

## Private Realtime checks

Use fresh test accounts A (host), B/C (accepted guests), D (pending or rejected outsider), E (staff). Use different browser profiles; verify real test emails and test avatars. For two accounts on the same computer, use normal and incognito windows. At least one additional confirmed attendee is required for the 3-person group.

| Test | Expected |
| --- | --- |
| Create and publish a named public venue plan; B/C request and A accepts | Day 8 self-service hosting works; no staff/venue approval; at least 3 confirmed |
| Open all 3 group rooms | Each shows Live updates after WebSocket connects |
| A types without sending | B/C show “Someone is typing…”; no draft text or identity in the broadcast |
| A stops, deletes text or sends | Indicator disappears or expires within roughly 6 seconds (allow transport/read time) |
| Send A → B, B → C | Messages appear without manually refreshing within a normal network round trip; record latency; no duplicate message on nonce retry |
| A open second tab | Same sender's second tab sees message; only eligible peer groups marked unread |
| B on /chat or /inbox | Unread group and notification update, then clear after reading latest visible message |
| B scrolls to older messages while A sends | B stays in place; Jump to latest button; no acknowledgement of unseen new messages |
| B hides tab and returns | Fresh snapshot, correct membership and unread state |
| Reject D or leave D pending | Cannot access group snapshot, typing or message send, no group message hint |
| A removes B or B blocks C | Access checks deny disallowed message fetch and sends; affected current room clears after signal/fallback and disappears from list |
| Restrict a test account via /admin | Same as above; no new private data; access/report/appeal rules preserved |
| Cancel a plan or advance test time across read-only/expiry | Composer unavailable; read-only until 24-hour expiry; no live typing outside open chat |
| While connected, turn network off, then on | Reconnect or fallback; no false “Sent” on failed write; resend same draft using nonce; no duplicates |
| Block WebSocket endpoint in DevTools (staging) | Authorized fetch still refreshes in ~5 seconds plus network time; no Realtime status claim |
| Sign out or switch user in a separate tab | Old channel removed; no old-account data delivered to new account |
| iOS/Android, 320px/390px widths | No horizontal overflow; composer keyboard usable; Report and Safety reachable; long text wraps |
| Desktop IME + Shift+Enter | Composition does not send prematurely; Shift+Enter inserts newline |
| Browser devtools WebSocket Frames | Server Broadcast contains only a fixed scope; topic is own auth UID; no plan IDs, message bodies, draft, other member identity, reports or recipient list in hints |
| Logged-out client and D attempt another account's Noxu topic | Authorization denied; trying to send fake Noxu-topic events is denied |
| Existing broad realtime policy test (staging only) | Noxu restrictive policies prevent reading another topic or spoofing a Noxu signal |
| API direct table access | `plan_messages`, `noxu_notifications`, `noxu_chat_typing`, reports, private profiles/storage/evidence remain inaccessible directly to other members |
| Cron jobs | Verify actual Day 7–10 runs; typing visibility expiry works even if cleanup has not run |
| Pilot pause | New publish/join/accept disabled, existing chat/safety access works as intended |
| Controlled load 5–10 then 30–50 *staging* participants | Inspect Realtime connection/message quotas, DB latency, API 429/5xx, actual mobile experience; don't overload real users or external providers |
| Production origin | Exact Auth Site URL/callbacks, real reset/confirmation, session refresh, signed-out routes; /setup hidden, HTTPS and headers |
| Support and incident review | Review reports, block/leave safely, obtain direct help via 112 where appropriate, no team/24h dispatch claims; verify solo-founder response procedure |

## Privacy inspection (owner)

- In Realtime Settings, disable **Allow public access**; the application creates private channels only. Keep Data API exposed schemas minimal. Do not add `realtime` or `noxu_private` to exposed schemas.
- Inspect `select schemaname,tablename from pg_publication_tables where pubname='supabase_realtime';` in SQL Editor. Noxu private app tables should not appear; Broadcast uses only `realtime.messages`.
- Realtime authorization can be cached while a channel is open. This design deliberately sends only content-free hints to a private per-user channel. Every snapshot/typing mutation rechecks server membership; a removed user cannot fetch more group messages even if an old channel is connected. Previously viewed/copied content cannot be recalled.
- The client never sends broadcast messages or Presence. Typing RPC stores an actor's current group and expiry, one row per member, no draft content, no typing history. Row is inaccessible to browsers directly. Owner may prune after one day.
- No persistent WebSocket credentials in logs/screenshots. Do not publish screenshots of real Auth tokens, user IDs, messages or reports.
- Retest Day 9 acceptance before admitting real users; review actual response and privacy operational requirements with qualified counsel.

A healthy marker or test pass does not replace hosted multi-account, concurrency, privacy, legal or human safety acceptance. No public rollout if critical tests fail.
