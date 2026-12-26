-- Run as database owner; verify job execution in Supabase Cron.
-- Typing is hidden after six seconds regardless of scheduling; retain rate-limit rows <1 day.
create extension if not exists pg_cron;
select cron.schedule('noxu-day10-typing-retention','55 3 * * *','select noxu_private.prune_day10();');
