-- Optional in isolated development; REQUIRED before admitting real beta users.
-- Run as database owner after 20261225_day7.sql, in the Supabase SQL Editor.
-- If pg_cron is not installed/enabled, enable Cron in the project dashboard first.
-- Re-running updates the same named job, rather than creating another one.
create extension if not exists pg_cron;
select cron.schedule(
  'noxu-day7-retention',
  '15 3 * * *',
  'select noxu_private.prune_day7();'
);
-- Check scheduled job and actual run history in Integrations > Cron.
-- Owner-only one-time cleanup, useful when testing:
-- select noxu_private.prune_day7();
