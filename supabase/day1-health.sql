-- Development project only. No personal data or application tables.
-- Safe to rerun. This function returns a fixed string and has no write access.
create or replace function public.noxu_day1_health()
returns text
language sql
stable
security invoker
set search_path = ''
as $$ select 'noxu-day1-ok'::text; $$;
revoke all on function public.noxu_day1_health() from public;
grant execute on function public.noxu_day1_health() to anon, authenticated;
