# Privacy operations — owner only

Practical pilot workflow, not a legal opinion or certification. Counsel must review actual data collection, purpose, disclosures, rules, grievance contact, retention, deletion and incident response requirements before external launch.

## Self-service
Members download a bounded JSON export of their own information (up to 500 rows per list), view their private photo, request account deletion or withdraw a pending request. It is not a complete legal access-request response. Supply additional data after verifying the requester and protecting third-party privacy. Never export another member's profile, reporter data, access tokens, invite hash, credentials or someone else's evidence.

## Request handling
1. /admin/privacy lists active requests to authorized staff. Verify account and identity using appropriate account-based checks; inspect active cases or lawful retention reasons. Record a member-visible review note without private evidence.
2. Start review. The member can no longer withdraw in-app while reviewing. If they ask to stop, confirm directly and record the appropriate decision/notes before irreversible action. Do not label the account deleted before actual completion.
3. Determine what must be preserved, minimized, anonymized or erased with counsel. Backups, evidence, shared history and external processors require separate handling. Request disables participation, not ability to access privacy/reporting or sign in.
4. When authorized, recheck current request (still reviewing), actual target UUID and permissions. Preserve only required records in restricted storage, not Git or personal public cloud folders.
5. Use Supabase Storage owner UI or authorized Storage API to remove user-owned objects (noxu-avatars/{user UUID}/avatar). Do NOT directly delete rows from storage.objects. Remove/reassign other owned objects as necessary. Then delete the Auth user in Authentication → Users with owner access. Do not ship a service-role key to the app to automate this. Verify the targeted account is gone, route access disabled, cascades worked and lawfully retained records remain appropriately restricted. Some reports/audit records or shared messages may survive by design; assess personal identifiers for erasure/anonymization as applicable.
6. Confirm completion to verified requester through the configured contact channel and maintain a minimal confidential operational record if required. In-app request row cascades when the user is deleted; app does not automatically notify completion.
7. For staff requests, transfer coverage/remove staff role first. Staff self-deletion and in-app staff restriction are blocked to reduce lockout. Owner can remove staff authorization and handle incidents directly.

Old access tokens may stay valid until expiration. Day 9 owner policies/participation guards check current Auth existence and confirmation; verify live session behavior. Already issued signed photo URLs expire separately. Reference: https://supabase.com/docs/guides/auth/managing-user-data

## Retention
Day 7 cleanup removes routine chat and notifications older than 30 days and captured evidence for closed reports older than 90 days. Day 8 removes feedback after 365 days and redacts resolved appeal details after 365 days. Day 9 removes old attempt windows after one day and invite rows 30 days after expiration. Day 10 keeps only one ephemeral typing row per actor, visible to eligible peers for at most six seconds and pruned after one day. Supabase Realtime stores content-free refresh hints (scope, recipient topic and event metadata) for its provider retention window (currently 72 hours; confirm service settings). No draft text or message bodies are broadcast. Report records, unresolved cases, audit records, profiles and other data are not comprehensively auto-erased. Operator must define further retention after review. Do not automatically erase evidence subject to preservation obligations; arrange necessary holds first. Verify Cron actually runs. Review backup retention separately.

## Privacy incident
Pause, contain (rotate secrets, revoke access, secure evidence), assess affected data and response obligations with counsel, communicate accurately and document steps. Never put leaked values into tickets, screenshots or Git.
