-- Noxu Day 5. Apply after Day 4, ONCE on the existing development project.
-- Rerunnable; preserves existing plans, accounts and bookmarks.
begin;
alter table public.plans add column if not exists duration_minutes integer not null default 90 check (duration_minutes between 15 and 720);
alter table public.plans add column if not exists revision integer not null default 1 check (revision > 0);
alter table public.plans add column if not exists updated_at timestamptz not null default now();
create index if not exists noxu_plans_host on public.plans(host_id, starts_at desc);

-- Exact venue is deliberately not a column on the discovery table.
create table if not exists public.plan_venues (
  plan_id uuid primary key references public.plans(id) on delete cascade,
  venue text not null check (char_length(btrim(venue)) between 0 and 300)
);
alter table public.plan_venues enable row level security;
revoke all on public.plan_venues from public, anon, authenticated;
-- No direct authenticated writes, no direct host-id or private venue reads.
grant select (duration_minutes) on public.plans to authenticated;

-- All RPCs run as their owner with an empty search path, explicitly check
-- auth.uid(), and never accept a caller-supplied host identity.
create or replace function public.noxu_host_save(p_id uuid, p_revision integer, p_payload jsonb, p_publish boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  existing public.plans%rowtype;
  plan_id_out uuid;
  v_title text := btrim(p_payload->>'title');
  v_description text := btrim(p_payload->>'description');
  v_category text := p_payload->>'category';
  v_city text := p_payload->>'city';
  v_locality text := btrim(p_payload->>'locality');
  v_venue text := btrim(coalesce(p_payload->>'venue',''));
  v_start timestamptz;
  v_duration integer;
  v_min integer;
  v_max integer;
  v_capacity integer;
  v_status text;
begin
  if actor is null or not exists (
    select 1 from public.profiles p join auth.users u on u.id=p.id
    where p.id=actor and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
  ) then raise exception using errcode='42501', message='profile_required'; end if;
  if p_publish is null or p_payload is null or jsonb_typeof(p_payload)<>'object' then
    raise exception using errcode='22023',message='invalid_plan';
  end if;
  -- Require an offset-bearing instant. Do not use database/session local time.
  if coalesce(p_payload->>'starts_at','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|[+-][0-9]{2}:[0-9]{2})$'
    or coalesce(p_payload->>'duration_minutes','') !~ '^[0-9]{1,6}$'
    or coalesce(p_payload->>'capacity','') !~ '^[0-9]{1,6}$'
    or coalesce(p_payload->>'budget_min','') !~ '^[0-9]{1,6}$'
    or coalesce(p_payload->>'budget_max','') !~ '^[0-9]{1,6}$'
  then raise exception using errcode='22023',message='invalid_plan'; end if;
  v_start := (p_payload->>'starts_at')::timestamptz;
  v_duration := (p_payload->>'duration_minutes')::integer;
  v_min := (p_payload->>'budget_min')::integer;
  v_max := (p_payload->>'budget_max')::integer;
  v_capacity := (p_payload->>'capacity')::integer;
  if v_title is null or char_length(v_title) not between 3 and 100
    or v_description is null or char_length(v_description) not between 1 and 2000
    or v_category is null or v_category not in ('Coffee & food','Movies','Badminton','Cricket','Board games','Gaming','Photography','Music','Fitness','Walks & outdoors','Art & culture','Weekend outings')
    or v_city is null or v_city not in ('Chandigarh','Mohali','Panchkula','Kharar')
    or v_locality is null or char_length(v_locality) not between 2 and 100
    or char_length(v_venue)>300 or (p_publish and char_length(v_venue)<2)
    or v_duration not between 15 and 720 or v_capacity not between 2 and 30
    or v_min not between 0 and 100000 or v_max not between v_min and 100000
    or v_start<=now() or v_start>now()+interval '90 days'
  then raise exception using errcode='22023',message='invalid_plan'; end if;

  v_status := case when p_publish then 'published' else 'draft' end;
  if p_id is null then
    -- Serialize creation per host to enforce a basic anti-spam cap.
    perform pg_advisory_xact_lock(hashtextextended(actor::text,5));
    if (select count(*) from public.plans p where p.host_id=actor and
        (p.status='draft' or (p.status='published' and p.starts_at>now()))) >= 20
    then raise exception using errcode='P0001',message='plan_limit'; end if;
    insert into public.plans(host_id,title,description,category,city,locality,starts_at,duration_minutes,budget_min,budget_max,capacity,status)
    values(actor,v_title,v_description,v_category,v_city,v_locality,v_start,v_duration,v_min,v_max,v_capacity,v_status)
    returning id into plan_id_out;
  else
    select * into existing from public.plans p where p.id=p_id and p.host_id=actor for update;
    if not found then raise exception using errcode='42501',message='plan_unavailable'; end if;
    if existing.revision is distinct from p_revision then raise exception using errcode='P0001',message='stale_plan'; end if;
    if existing.status='cancelled' or (existing.status='published' and existing.starts_at<=now())
      or (existing.status='published' and not p_publish)
    then raise exception using errcode='P0001',message='plan_locked'; end if;
    update public.plans set title=v_title,description=v_description,category=v_category,city=v_city,
      locality=v_locality,starts_at=v_start,duration_minutes=v_duration,budget_min=v_min,budget_max=v_max,
      capacity=v_capacity,status=v_status,updated_at=now(),revision=revision+1 where id=p_id;
    plan_id_out := p_id;
  end if;
  insert into public.plan_venues(plan_id,venue) values(plan_id_out,v_venue)
    on conflict(plan_id) do update set venue=excluded.venue;
  return plan_id_out;
end;
$$;

create or replace function public.noxu_host_cancel(p_id uuid,p_revision integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); existing public.plans%rowtype;
begin
  if actor is null or not exists(select 1 from public.profiles p where p.id=actor)
  then raise exception using errcode='42501',message='profile_required'; end if;
  select * into existing from public.plans p where p.id=p_id and p.host_id=actor for update;
  if not found then raise exception using errcode='42501',message='plan_unavailable'; end if;
  if existing.revision is distinct from p_revision then raise exception using errcode='P0001',message='stale_plan'; end if;
  if existing.status='cancelled' or (existing.status='published' and existing.starts_at<=now())
  then raise exception using errcode='P0001',message='plan_locked'; end if;
  update public.plans set status='cancelled',updated_at=now(),revision=revision+1 where id=p_id;
  return p_id;
end; $$;

-- Owner dashboard. No host identifiers or account information returned.
create or replace function public.noxu_host_list(p_tab text,p_offset integer)
returns table(id uuid,title text,description text,category text,city text,locality text,starts_at timestamptz,duration_minutes integer,budget_min integer,budget_max integer,capacity integer,status text,revision integer)
language sql stable security definer set search_path='' as $$
  select p.id,p.title,p.description,p.category,p.city,p.locality,p.starts_at,p.duration_minutes,p.budget_min,p.budget_max,p.capacity,p.status,p.revision
  from public.plans p
  where p.host_id=auth.uid() and auth.uid() is not null
    and case p_tab
      when 'upcoming' then p.status='published' and p.starts_at>now()
      when 'drafts' then p.status='draft'
      when 'past' then p.status='published' and p.starts_at<=now()
      when 'cancelled' then p.status='cancelled'
      when 'all' then true else false end
  order by p.updated_at desc,p.id
  limit 13 offset greatest(0,least(coalesce(p_offset,0),12000));
$$;

create or replace function public.noxu_host_get(p_id uuid)
returns table(id uuid,title text,description text,category text,city text,locality text,starts_at timestamptz,duration_minutes integer,budget_min integer,budget_max integer,capacity integer,status text,revision integer,venue text)
language sql stable security definer set search_path='' as $$
  select p.id,p.title,p.description,p.category,p.city,p.locality,p.starts_at,p.duration_minutes,p.budget_min,p.budget_max,p.capacity,p.status,p.revision,coalesce(v.venue,'')
  from public.plans p left join public.plan_venues v on v.plan_id=p.id
  where p.id=p_id and p.host_id=auth.uid() and auth.uid() is not null;
$$;

-- Public host identity limited to a chosen display name and viewer ownership.
-- No profile IDs, emails, birth dates, avatars, or private meeting details.
create or replace function public.noxu_plan_host(p_id uuid)
returns table(display_name text,is_host boolean)
language sql stable security definer set search_path='' as $$
  select h.display_name,coalesce(p.host_id=auth.uid(),false)
  from public.plans p left join public.profiles h on h.id=p.host_id
  where p.id=p_id and p.status='published' and p.starts_at>now()
    and exists(select 1 from public.profiles viewer where viewer.id=auth.uid());
$$;

revoke all on function public.noxu_host_save(uuid,integer,jsonb,boolean),public.noxu_host_cancel(uuid,integer),
 public.noxu_host_list(text,integer),public.noxu_host_get(uuid),public.noxu_plan_host(uuid) from public,anon,authenticated;
grant execute on function public.noxu_host_save(uuid,integer,jsonb,boolean),public.noxu_host_cancel(uuid,integer),
 public.noxu_host_list(text,integer),public.noxu_host_get(uuid),public.noxu_plan_host(uuid) to authenticated;

create or replace function public.noxu_day5_health() returns text language sql stable security invoker set search_path='' as $$ select 'noxu-day5-ok'::text; $$;
revoke all on function public.noxu_day5_health() from public,anon,authenticated;
grant execute on function public.noxu_day5_health() to anon,authenticated;
notify pgrst, 'reload schema';
commit;
