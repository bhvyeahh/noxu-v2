-- Required before admitting real beta users. Run as database owner after Day 8.
-- This supplements the Day 7 message/evidence retention job.
create extension if not exists pg_cron;
select cron.schedule('noxu-day8-retention','30 3 * * *','select noxu_private.prune_day8();');
-- Verify actual run history in Integrations > Cron. Do not expose the private function.
-- For owner-only manual testing: select noxu_private.prune_day8();
