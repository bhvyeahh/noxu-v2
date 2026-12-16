-- Day 4: discovery and private bookmarks. Run after Day 3. No sample data.
begin;
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  host_id uuid references public.profiles(id) on delete cascade,
  title text not null check(char_length(btrim(title)) between 3 and 100),
  description text not null check(char_length(btrim(description)) between 1 and 2000),
  category text not null check(category in ('Coffee & food','Movies','Badminton','Cricket','Board games','Gaming','Photography','Music','Fitness','Walks & outdoors','Art & culture','Weekend outings')),
  city text not null check(city in ('Chandigarh','Mohali','Panchkula','Kharar')),
  locality text not null check(char_length(btrim(locality)) between 2 and 100),
  starts_at timestamptz not null,
  budget_min integer not null default 0 check(budget_min between 0 and 100000),
  budget_max integer not null default 0 check(budget_max between budget_min and 100000),
  capacity integer not null check(capacity between 2 and 30),
  status text not null default 'draft' check(status in ('draft','published','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists noxu_plans_discovery on public.plans (starts_at,id) where status='published';
create index if not exists noxu_plans_city on public.plans (city,starts_at) where status='published';
create index if not exists noxu_plans_category on public.plans (category,starts_at) where status='published';
create table if not exists public.saved_plans (
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key(user_id,plan_id)
);
create index if not exists noxu_saved_plan_lookup on public.saved_plans(plan_id);
alter table public.plans enable row level security;
alter table public.saved_plans enable row level security;
revoke all on public.plans, public.saved_plans from public, anon, authenticated;
-- No user creation/editing privileges until Day 5. No exact addresses in this table.
grant select (id,title,description,category,city,locality,starts_at,budget_min,budget_max,capacity,status,created_at) on public.plans to authenticated;
grant select, delete on public.saved_plans to authenticated;
grant insert(user_id,plan_id) on public.saved_plans to authenticated;
drop policy if exists noxu_plans_discover on public.plans;
create policy noxu_plans_discover on public.plans for select to authenticated using (
  status='published' and starts_at>now() and exists(select 1 from public.profiles p where p.id=(select auth.uid()))
);
drop policy if exists noxu_saved_read on public.saved_plans;
create policy noxu_saved_read on public.saved_plans for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists noxu_saved_insert on public.saved_plans;
create policy noxu_saved_insert on public.saved_plans for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.plans p where p.id=plan_id and p.status='published' and p.starts_at>now()));
drop policy if exists noxu_saved_delete on public.saved_plans;
create policy noxu_saved_delete on public.saved_plans for delete to authenticated using(user_id=(select auth.uid()));
create or replace function public.noxu_day4_health() returns text language sql stable security invoker set search_path='' as $$ select 'noxu-day4-ok'::text; $$;
revoke all on function public.noxu_day4_health() from public;
grant execute on function public.noxu_day4_health() to anon,authenticated;
commit;
