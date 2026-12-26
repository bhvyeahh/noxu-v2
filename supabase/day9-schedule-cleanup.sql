-- Required before admitting real pilot users; also enable and check Day 7 and Day 8 cleanup jobs.
-- Run in Supabase SQL Editor as database owner. If required enable Cron in dashboard first.
create extension if not exists pg_cron;
select cron.schedule('noxu-day9-retention','45 3 * * *','select noxu_private.prune_day9();');
-- Verify job and actual execution history in Integrations > Cron.
-- Expired invite hashes: +30 days. Attempt windows: +1 day.
