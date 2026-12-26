-- Day 6: closed beta, group participation, reviewed venues, safety.
-- Run after Day 5. Never rerun older migrations over Day 6.
begin;
create schema if not exists noxu_private;
revoke all on schema noxu_private from public,anon,authenticated;
create table if not exists public.beta_access (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 state text not null check(state in ('approved','restricted')),
 updated_at timestamptz not null default now()
);
create table if not exists public.beta_admins (
 user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.approved_venues (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(btrim(name)) between 2 and 100),
 city text not null check(city in ('Chandigarh','Mohali','Panchkula','Kharar')),
 locality text not null check(char_length(btrim(locality)) between 2 and 100),
 address text not null check(char_length(btrim(address)) between 5 and 200),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.plans add column if not exists venue_id uuid references public.approved_venues(id);
alter table public.plans add column if not exists host_consent_version text;
alter table public.plans add column if not exists host_consented_at timestamptz;
-- Historical and draft records remain; legacy future plans need a reviewed venue.
update public.plans set status='draft',revision=revision+1,updated_at=now()
 where status='published' and starts_at>now() and venue_id is null and host_id is not null;

create table if not exists public.plan_requests (
 id uuid primary key default gen_random_uuid(),
 plan_id uuid not null references public.plans(id) on delete cascade,
 guest_id uuid not null references public.profiles(id) on delete cascade,
 introduction text not null check(char_length(introduction)<=240),
 consent_version text not null check(consent_version='beta-v1'),
 state text not null default 'pending' check(state in ('pending','accepted','rejected','withdrawn','removed','cancelled')),
 requested_at timestamptz not null default now(),
 decided_at timestamptz,
 approved_at timestamptz,
 check_in text check(check_in in ('arrived','left')),
 check_in_at timestamptz,
 unique(plan_id,guest_id)
);
create index if not exists noxu_request_guest on public.plan_requests(guest_id,requested_at desc);
create index if not exists noxu_request_plan on public.plan_requests(plan_id,state);
create table if not exists public.host_checkins (
 plan_id uuid primary key references public.plans(id) on delete cascade,
 state text not null check(state in ('arrived','left')),
 checked_at timestamptz not null default now()
);
create table if not exists public.member_blocks (
 id uuid primary key default gen_random_uuid(),
 blocker uuid not null references public.profiles(id) on delete cascade,
 blocked uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 check(blocker<>blocked),unique(blocker,blocked)
);
create index if not exists noxu_block_reverse on public.member_blocks(blocked,blocker);
create table if not exists public.safety_reports (
 id uuid primary key default gen_random_uuid(),
 plan_id uuid references public.plans(id) on delete set null,
 reporter uuid references public.profiles(id) on delete set null,
 subject uuid references public.profiles(id) on delete set null,
 category text not null check(category in ('harassment','sexual_advances','intoxication','threats','impersonation','unsafe_venue','other')),
 details text not null check(char_length(btrim(details)) between 5 and 1500),
 state text not null default 'open' check(state in ('open','reviewing','closed')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null,
 review_note text check(char_length(review_note)<=500),
 unique(plan_id,reporter,subject,category)
);
create index if not exists noxu_reports_open on public.safety_reports(state,created_at desc);
create table if not exists public.safety_audit (
 id uuid primary key default gen_random_uuid(),
 staff_id uuid references auth.users(id) on delete set null,
 action text not null,
 target_id uuid,
 note text,
 created_at timestamptz not null default now()
);
alter table public.safety_audit enable row level security;
revoke all on public.safety_audit from public,anon,authenticated;

alter table public.beta_access enable row level security;
alter table public.beta_admins enable row level security;
alter table public.approved_venues enable row level security;
alter table public.plan_requests enable row level security;
alter table public.host_checkins enable row level security;
alter table public.member_blocks enable row level security;
alter table public.safety_reports enable row level security;
revoke all on public.beta_access,public.beta_admins,public.approved_venues,public.plan_requests,public.host_checkins,public.member_blocks,public.safety_reports from public,anon,authenticated;

-- All mutations which affect discovery, approval, blocks, edits, or moderation
-- acquire the same transaction lock. Intentionally serial for a 30–50 person beta.
create or replace function noxu_private.lock_beta() returns void language sql set search_path='' as $$ select pg_advisory_xact_lock(606060::bigint); $$;
create or replace function noxu_private.verified(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=p_user and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false) and p.date_of_birth<=(current_date-interval '18 years')::date)
$$;
create or replace function noxu_private.has_photo(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from storage.objects o where o.bucket_id='noxu-avatars' and o.name=p_user::text||'/avatar')
$$;
create or replace function noxu_private.allowed(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select noxu_private.verified(p_user) and noxu_private.has_photo(p_user) and exists(select 1 from public.beta_access a where a.user_id=p_user and a.state='approved')
$$;
create or replace function noxu_private.admin(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select noxu_private.verified(p_user) and exists(select 1 from public.beta_admins a where a.user_id=p_user)
$$;
create or replace function noxu_private.blocked(a uuid,b uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.member_blocks m where (m.blocker=a and m.blocked=b) or (m.blocker=b and m.blocked=a))
$$;
create or replace function noxu_private.conflict(p_plan uuid,p_guest uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.plans p where p.id=p_plan and noxu_private.blocked(p.host_id,p_guest))
 or exists(select 1 from public.plan_requests r where r.plan_id=p_plan and r.state='accepted' and r.guest_id<>p_guest and noxu_private.blocked(r.guest_id,p_guest))
$$;
create or replace function noxu_private.live(p_plan uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.plans p join public.approved_venues v on v.id=p.venue_id where p.id=p_plan and p.status='published' and p.capacity between 3 and 6 and p.host_consent_version='beta-v1' and p.host_consented_at is not null and v.active and noxu_private.allowed(p.host_id))
$$;
create or replace function noxu_private.headcount(p_plan uuid) returns integer language sql stable security definer set search_path='' as $$
 select 1+count(*)::integer from public.plan_requests r where r.plan_id=p_plan and r.state='accepted'
$$;
create or replace function noxu_private.group_ready(p_plan uuid) returns boolean language sql stable security definer set search_path='' as $$
 select noxu_private.live(p_plan) and (select count(*) from public.plan_requests r where r.plan_id=p_plan and r.state='accepted' and noxu_private.allowed(r.guest_id))>=2
$$;
create or replace function noxu_private.actor_allowed() returns void language plpgsql security definer set search_path='' as $$
 begin if not noxu_private.allowed(auth.uid()) then raise exception using errcode='42501',message='beta_required'; end if; end;
$$;
create or replace function noxu_private.require_admin() returns void language plpgsql security definer set search_path='' as $$
 begin if not noxu_private.admin(auth.uid()) then raise exception using errcode='42501',message='staff_required'; end if; end;
$$;
create or replace function public.noxu_beta_status()
returns table(state text,photo_present boolean,is_admin boolean)
language sql stable security definer set search_path='' as $$
 select case when a.state='restricted' then 'restricted' when noxu_private.allowed(auth.uid()) then 'approved' else 'pending' end,
 noxu_private.has_photo(auth.uid()),noxu_private.admin(auth.uid())
 from (select auth.uid() as id) caller left join public.beta_access a on a.user_id=caller.id
 where caller.id is not null
$$;
create or replace function public.noxu_can_discover(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select noxu_private.allowed(auth.uid()) and noxu_private.live(p_id)
 and exists(select 1 from public.plans p where p.id=p_id and p.starts_at>now())
 and not noxu_private.conflict(p_id,auth.uid())
$$;
drop policy if exists noxu_plans_discover on public.plans;
create policy noxu_plans_discover on public.plans for select to authenticated using(public.noxu_can_discover(id));
-- Existing bookmark INSERT policy also uses plans RLS. Private bookmarks remain deletable.

create or replace function public.noxu_venues()
returns table(id uuid,name text,city text,locality text,address text)
language sql stable security definer set search_path='' as $$
 select v.id,v.name,v.city,v.locality,v.address from public.approved_venues v
 where v.active and noxu_private.allowed(auth.uid()) order by v.city,v.name
$$;
-- Move legacy write functions to a schema not callable by clients.
do $$
begin
 if to_regprocedure('noxu_private.noxu_host_save(uuid,integer,jsonb,boolean)') is null then
  alter function public.noxu_host_save(uuid,integer,jsonb,boolean) set schema noxu_private;
 end if;
 if to_regprocedure('noxu_private.noxu_host_cancel(uuid,integer)') is null then
  alter function public.noxu_host_cancel(uuid,integer) set schema noxu_private;
 end if;
end $$;
revoke all on function noxu_private.noxu_host_save(uuid,integer,jsonb,boolean),noxu_private.noxu_host_cancel(uuid,integer) from public,anon,authenticated;
create or replace function public.noxu_host_save(p_id uuid,p_revision integer,p_payload jsonb,p_publish boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); v public.approved_venues%rowtype; old public.plans%rowtype; new_id uuid; start_at timestamptz; end_at timestamptz; cap integer; dur integer;
begin
 perform noxu_private.lock_beta(); perform noxu_private.actor_allowed();
 if p_payload is null or jsonb_typeof(p_payload)<>'object' or p_publish is null then raise exception using errcode='22023',message='invalid_plan'; end if;
 if p_id is not null then
  select * into old from public.plans where id=p_id and host_id=actor for update;
  if not found then raise exception using errcode='42501',message='plan_unavailable'; end if;
  if exists(select 1 from public.plan_requests r where r.plan_id=p_id and r.state in ('pending','accepted')) then raise exception using errcode='P0001',message='plan_has_requests'; end if;
 end if;
 cap:=(p_payload->>'capacity')::integer; dur:=(p_payload->>'duration_minutes')::integer;
 if cap is null or cap not between 3 and 6 or dur is null or dur not between 15 and 180 then raise exception using errcode='22023',message='group_rules'; end if;
 if p_payload->>'venue_id' is not null and p_payload->>'venue_id'<>'' then
  select * into v from public.approved_venues where id=(p_payload->>'venue_id')::uuid and active;
  if not found then raise exception using errcode='22023',message='venue_required'; end if;
 end if;
 if p_publish and v.id is null then raise exception using errcode='22023',message='venue_required'; end if;
 if p_publish and p_payload->>'consent_version' is distinct from 'beta-v1' then raise exception using errcode='22023',message='consent_required'; end if;
 -- Public plan text must not point to private contact channels. Not a substitute for moderation.
 if concat_ws(' ',p_payload->>'title',p_payload->>'description',p_payload->>'locality') ~* 'https?://|www\.|[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}|[0-9][0-9 ()+.-]{8,}[0-9]' then raise exception using errcode='22023',message='no_contacts'; end if;
 start_at:=(p_payload->>'starts_at')::timestamptz;end_at:=start_at+make_interval(mins=>dur);
 if p_publish and (start_at is null or (start_at at time zone 'Asia/Kolkata')::time<time '08:00' or (end_at at time zone 'Asia/Kolkata')::time>time '21:00' or (start_at at time zone 'Asia/Kolkata')::date<>(end_at at time zone 'Asia/Kolkata')::date) then raise exception using errcode='22023',message='daytime_only'; end if;
 -- Never keep caller-supplied arbitrary location text in the exact venue field.
 p_payload:=p_payload||jsonb_build_object('venue',case when v.id is null then '' else left(v.name||' — '||v.address,300) end);
 if v.id is not null then p_payload:=p_payload||jsonb_build_object('city',v.city,'locality',v.locality); end if;
 new_id:=noxu_private.noxu_host_save(p_id,p_revision,p_payload,p_publish);
 update public.plans set venue_id=v.id,host_consent_version=case when p_publish then 'beta-v1' end,host_consented_at=case when p_publish then now() end where id=new_id;
 return new_id;
end $$;
create or replace function public.noxu_host_cancel(p_id uuid,p_revision integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare p public.plans%rowtype;
begin
 perform noxu_private.lock_beta();
 select * into p from public.plans where id=p_id and host_id=auth.uid() for update;
 if not found then raise exception using errcode='42501',message='plan_unavailable'; end if;
 if p.revision is distinct from p_revision then raise exception using errcode='P0001',message='stale_plan'; end if;
 if p.status='cancelled' or (p.status='published' and p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours'<=now()) then raise exception using errcode='P0001',message='plan_locked'; end if;
 update public.plans set status='cancelled',revision=revision+1,updated_at=now() where id=p_id;
 update public.plan_requests set state='cancelled',decided_at=now() where plan_id=p_id and state in ('pending','accepted');
 return p_id;
end $$;
create or replace function public.noxu_host_venue(p_id uuid) returns uuid language sql stable security definer set search_path='' as $$
 select p.venue_id from public.plans p where p.id=p_id and p.host_id=auth.uid()
$$;
-- Replace Day 5 host display function so it cannot bypass the new gate.
create or replace function public.noxu_plan_host(p_id uuid) returns table(display_name text,is_host boolean)
language sql stable security definer set search_path='' as $$
 select h.display_name,p.host_id=auth.uid() from public.plans p join public.profiles h on h.id=p.host_id
 where p.id=p_id and public.noxu_can_discover(p_id)
$$;

create or replace function public.noxu_plan_join(p_id uuid,p_intro text,p_consent text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); p public.plans%rowtype; rid uuid;
begin
 perform noxu_private.lock_beta();perform noxu_private.actor_allowed();
 select * into p from public.plans where id=p_id for update;
 if not found or p.host_id=actor or not public.noxu_can_discover(p_id) then raise exception using errcode='42501',message='plan_unavailable'; end if;
 if p_consent is distinct from 'beta-v1' then raise exception using errcode='22023',message='consent_required'; end if;
 if p_intro is null or char_length(btrim(p_intro))>240 or p_intro ~* 'https?://|www\.|[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}|[0-9][0-9 ()+.-]{8,}[0-9]' then raise exception using errcode='22023',message='no_contacts'; end if;
 if exists(select 1 from public.plan_requests r where r.plan_id=p_id and r.guest_id=actor) then raise exception using errcode='P0001',message='request_exists'; end if;
 if noxu_private.headcount(p_id)>=p.capacity then raise exception using errcode='P0001',message='plan_full'; end if;
 if (select count(*) from public.plan_requests r where r.guest_id=actor and r.requested_at>now()-interval '24 hours')>=10 or (select count(*) from public.plan_requests r where r.guest_id=actor and r.state='pending' and exists(select 1 from public.plans p2 where p2.id=r.plan_id and p2.starts_at>now() and p2.status='published'))>=10 then raise exception using errcode='P0001',message='request_limit'; end if;
 insert into public.plan_requests(plan_id,guest_id,introduction,consent_version) values(p_id,actor,btrim(p_intro),p_consent) returning id into rid;
 return rid;
end $$;
create or replace function public.noxu_request_decide(p_id uuid,p_request uuid,p_decision text)
returns void language plpgsql security definer set search_path='' as $$
declare p public.plans%rowtype; r public.plan_requests%rowtype;
begin
 perform noxu_private.lock_beta();
 select * into p from public.plans where id=p_id and host_id=auth.uid() for update;
 if not found then raise exception using errcode='42501',message='plan_unavailable'; end if;
 select * into r from public.plan_requests where id=p_request and plan_id=p_id for update;
 if not found then raise exception using errcode='42501',message='request_unavailable'; end if;
 if p_decision='remove' and r.state='accepted' and p.status='published' and p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours'>now() then
  update public.plan_requests set state='removed',decided_at=now() where id=r.id;return;
 end if;
 if p_decision is null or p_decision not in ('accept','reject') or r.state<>'pending' then raise exception using errcode='P0001',message='request_closed'; end if;
 if p_decision='reject' then update public.plan_requests set state='rejected',decided_at=now() where id=r.id;return; end if;
 perform noxu_private.actor_allowed();
 if p.starts_at<=now() or not noxu_private.live(p_id) or not noxu_private.allowed(r.guest_id) or noxu_private.conflict(p_id,r.guest_id) then raise exception using errcode='P0001',message='request_unavailable'; end if;
 if noxu_private.headcount(p_id)>=p.capacity then raise exception using errcode='P0001',message='plan_full'; end if;
 update public.plan_requests set state='accepted',decided_at=now(),approved_at=now() where id=r.id;
end $$;
create or replace function public.noxu_request_leave(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform noxu_private.lock_beta();
 update public.plan_requests set state='withdrawn',decided_at=now() where plan_id=p_id and guest_id=auth.uid() and state in ('pending','accepted');
 if not found then raise exception using errcode='P0001',message='request_closed'; end if;
end $$;

-- Public detail contains only a staffed public venue (never GPS), group size and own state.
create or replace function public.noxu_plan_participation(p_id uuid)
returns table(venue_name text,venue_address text,confirmed integer,request_state text,is_host boolean,ready boolean)
language sql stable security definer set search_path='' as $$
 select v.name,v.address,noxu_private.headcount(p.id),r.state,p.host_id=auth.uid(),noxu_private.group_ready(p.id)
 from public.plans p join public.approved_venues v on v.id=p.venue_id
 left join public.plan_requests r on r.plan_id=p.id and r.guest_id=auth.uid()
 where p.id=p_id and public.noxu_can_discover(p.id)
$$;
create or replace function public.noxu_host_requests(p_id uuid)
returns table(request_id uuid,display_name text,introduction text,state text,requested_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.id,pr.display_name,r.introduction,r.state,r.requested_at
 from public.plan_requests r join public.plans p on p.id=r.plan_id join public.profiles pr on pr.id=r.guest_id
 where p.id=p_id and p.host_id=auth.uid() and noxu_private.allowed(auth.uid())
 and not noxu_private.blocked(p.host_id,r.guest_id)
 order by case r.state when 'pending' then 0 when 'accepted' then 1 else 2 end,r.requested_at
 limit 100
$$;
-- My plans retains status for withdrawn/rejected/cancelled, without venue or roster.
create or replace function public.noxu_my_requests(p_offset integer)
returns table(plan_id uuid,title text,category text,starts_at timestamptz,duration_minutes integer,city text,locality text,state text,plan_status text,confirmed integer,capacity integer,ready boolean)
language sql stable security definer set search_path='' as $$
 select p.id,p.title,p.category,p.starts_at,p.duration_minutes,p.city,p.locality,r.state,p.status,
 case when r.state='accepted' and noxu_private.live(p.id) and noxu_private.allowed(auth.uid()) then noxu_private.headcount(p.id) else 0 end,p.capacity,
 r.state='accepted' and noxu_private.live(p.id) and noxu_private.allowed(auth.uid()) and not noxu_private.conflict(p.id,auth.uid()) and noxu_private.group_ready(p.id)
 from public.plan_requests r join public.plans p on p.id=r.plan_id where r.guest_id=auth.uid()
 order by r.requested_at desc,r.id limit 13 offset greatest(0,least(coalesce(p_offset,0),12000))
$$;
create or replace function public.noxu_my_request(p_id uuid)
returns table(plan_id uuid,title text,category text,starts_at timestamptz,duration_minutes integer,city text,locality text,state text,plan_status text,confirmed integer,capacity integer,ready boolean)
language sql stable security definer set search_path='' as $$
 select p.id,p.title,p.category,p.starts_at,p.duration_minutes,p.city,p.locality,r.state,p.status,
 case when r.state='accepted' and noxu_private.live(p.id) and noxu_private.allowed(auth.uid()) then noxu_private.headcount(p.id) else 0 end,p.capacity,
 r.state='accepted' and noxu_private.live(p.id) and noxu_private.allowed(auth.uid()) and not noxu_private.conflict(p.id,auth.uid()) and noxu_private.group_ready(p.id)
 from public.plan_requests r join public.plans p on p.id=r.plan_id where r.guest_id=auth.uid() and p.id=p_id
$$;
-- Accepted guest or host safety view. Member records limited to this plan.
create or replace function public.noxu_meetup(p_id uuid)
returns table(plan_id uuid,title text,starts_at timestamptz,duration_minutes integer,status text,capacity integer,confirmed integer,ready boolean,venue_name text,venue_address text,host_name text,is_host boolean,check_in text)
language sql stable security definer set search_path='' as $$
 select p.id,p.title,p.starts_at,p.duration_minutes,p.status,p.capacity,noxu_private.headcount(p.id),
 noxu_private.live(p.id) and noxu_private.group_ready(p.id),
 case when noxu_private.live(p.id) and now()<=p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours' then v.name end,
 case when noxu_private.live(p.id) and now()<=p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours' then v.address end,
 h.display_name,p.host_id=auth.uid(),case when p.host_id=auth.uid() then hc.state else r.check_in end
 from public.plans p join public.profiles h on h.id=p.host_id left join public.approved_venues v on v.id=p.venue_id
 left join public.plan_requests r on r.plan_id=p.id and r.guest_id=auth.uid()
 left join public.host_checkins hc on hc.plan_id=p.id
 where p.id=p_id and noxu_private.allowed(auth.uid()) and not noxu_private.conflict(p.id,auth.uid())
 and (p.host_id=auth.uid() or (r.state='accepted' and noxu_private.live(p.id)))
$$;
create or replace function public.noxu_meetup_members(p_id uuid)
returns table(request_id uuid,display_name text)
language sql stable security definer set search_path='' as $$
 select r.id,h.display_name from public.plan_requests r join public.profiles h on h.id=r.guest_id
 where r.plan_id=p_id and r.state='accepted' and r.guest_id<>auth.uid() and noxu_private.allowed(r.guest_id)
 and not noxu_private.blocked(r.guest_id,auth.uid()) and exists(select 1 from public.noxu_meetup(p_id) m where m.status='published' and m.venue_name is not null)
 order by r.approved_at
$$;
create or replace function public.noxu_check_in(p_id uuid,p_state text)
returns void language plpgsql security definer set search_path='' as $$
declare m record;
begin
 perform noxu_private.lock_beta();
 if p_state not in ('arrived','left') or p_state is null then raise exception using errcode='22023',message='invalid_checkin'; end if;
 select * into m from public.noxu_meetup(p_id);
 if not found or m.status<>'published' or m.venue_name is null or now()<m.starts_at-interval '30 minutes' or now()>m.starts_at+make_interval(mins=>m.duration_minutes)+interval '2 hours' or (p_state='arrived' and not m.ready) then raise exception using errcode='P0001',message='checkin_unavailable'; end if;
 if m.is_host then insert into public.host_checkins(plan_id,state) values(p_id,p_state) on conflict(plan_id) do update set state=excluded.state,checked_at=now();
 else update public.plan_requests set check_in=p_state,check_in_at=now() where plan_id=p_id and guest_id=auth.uid() and state='accepted'; end if;
end $$;

create or replace function public.noxu_safety_action(p_plan_id uuid,p_member_id uuid,p_action text,p_category text,p_details text)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); p public.plans%rowtype; target uuid; self_join public.plan_requests%rowtype; other_join public.plan_requests%rowtype;
begin
 perform noxu_private.lock_beta();
 if not noxu_private.verified(actor) then raise exception using errcode='42501',message='profile_required'; end if;
 if p_action not in ('block','report','report_block') or p_action is null then raise exception using errcode='22023',message='invalid_safety_action'; end if;
 select * into p from public.plans where id=p_plan_id;
 if not found or p.host_id is null then raise exception using errcode='42501',message='plan_unavailable'; end if;
 select * into self_join from public.plan_requests where plan_id=p_plan_id and guest_id=actor;
 if actor<>p.host_id and self_join.id is null and not public.noxu_can_discover(p_plan_id) then raise exception using errcode='42501',message='plan_unavailable'; end if;
 if p_member_id is null then target:=p.host_id;
 else
  select * into other_join from public.plan_requests where id=p_member_id and plan_id=p_plan_id;
  if not found or (actor<>p.host_id and (self_join.approved_at is null or other_join.approved_at is null or (self_join.state<>'accepted' and self_join.decided_at<other_join.approved_at) or (other_join.state<>'accepted' and other_join.decided_at<self_join.approved_at))) then raise exception using errcode='42501',message='request_unavailable'; end if;
  target:=other_join.guest_id;
 end if;
 if target=actor or target is null then raise exception using errcode='22023',message='invalid_safety_action'; end if;
 if p_action in ('report','report_block') then
  if p_category is null or p_category not in ('harassment','sexual_advances','intoxication','threats','impersonation','unsafe_venue','other') or p_details is null or char_length(btrim(p_details)) not between 5 and 1500 then raise exception using errcode='22023',message='invalid_report'; end if;
  -- Basic anti-spam ceiling; duplicates are idempotent and never overwrite evidence.
  if (select count(*) from public.safety_reports where reporter=actor and created_at>now()-interval '24 hours')>=20 then raise exception using errcode='P0001',message='report_limit'; end if;
  insert into public.safety_reports(plan_id,reporter,subject,category,details) values(p_plan_id,actor,target,p_category,btrim(p_details)) on conflict(plan_id,reporter,subject,category) do nothing;
 end if;
 if p_action in ('block','report_block') then
  insert into public.member_blocks(blocker,blocked) values(actor,target) on conflict(blocker,blocked) do nothing;
  -- If the blocker is a guest sharing a plan with this person, the blocker leaves.
  -- If blocker hosts, remove the blocked guest. Also end pending requests between them.
  update public.plan_requests r set state=case when r.guest_id=actor then 'withdrawn' else 'removed' end,decided_at=now()
  from public.plans p2 where p2.id=r.plan_id and p2.status='published' and p2.starts_at+make_interval(mins=>p2.duration_minutes)+interval '2 hours'>now()
  and r.state in ('pending','accepted')
  and ((r.guest_id=actor and (p2.host_id=target or exists(select 1 from public.plan_requests x where x.plan_id=p2.id and x.guest_id=target and x.state='accepted')))
    or (r.guest_id=target and p2.host_id=actor));
 end if;
end $$;
create or replace function public.noxu_safety_targets(p_id uuid)
returns table(request_id uuid,display_name text,state text)
language sql stable security definer set search_path='' as $$
 select r.id,h.display_name,r.state from public.plan_requests r join public.profiles h on h.id=r.guest_id join public.plans p on p.id=r.plan_id
 where r.plan_id=p_id and r.guest_id<>auth.uid() and (p.host_id=auth.uid() or (r.approved_at is not null and exists(select 1 from public.plan_requests me where me.plan_id=p_id and me.guest_id=auth.uid() and me.approved_at is not null and (me.state='accepted' or me.decided_at>=r.approved_at) and (r.state='accepted' or r.decided_at>=me.approved_at))))
 and noxu_private.verified(auth.uid()) order by r.requested_at limit 100
$$;
create or replace function public.noxu_blocks()
returns table(id uuid,display_name text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select b.id,p.display_name,b.created_at from public.member_blocks b join public.profiles p on p.id=b.blocked where b.blocker=auth.uid() order by b.created_at desc
$$;
create or replace function public.noxu_unblock(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin perform noxu_private.lock_beta();delete from public.member_blocks where id=p_id and blocker=auth.uid();end $$;
create or replace function public.noxu_my_reports()
returns table(id uuid,category text,state text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.id,r.category,r.state,r.created_at from public.safety_reports r where r.reporter=auth.uid() order by r.created_at desc limit 100
$$;

-- Staff-only operations. App users cannot assign admin roles or self-approve.
create or replace function public.noxu_staff_members(p_query text,p_offset integer)
returns table(user_id uuid,display_name text,email text,photo_present boolean,verified boolean,state text)
language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return query select p.id,p.display_name,u.email::text,noxu_private.has_photo(p.id),noxu_private.verified(p.id),coalesce(a.state,'pending')
 from public.profiles p join auth.users u on u.id=p.id left join public.beta_access a on a.user_id=p.id
 where coalesce(p_query,'')='' or position(lower(left(p_query,100)) in lower(coalesce(u.email,'')||' '||p.display_name))>0
 order by p.created_at desc,p.id limit 31 offset greatest(0,least(coalesce(p_offset,0),12000));
end $$;
create or replace function public.noxu_staff_access(p_user uuid,p_state text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_state is null or p_state not in ('approved','restricted') or not exists(select 1 from public.profiles where id=p_user) then raise exception using errcode='22023',message='invalid_access'; end if;
 if p_state='approved' and (not noxu_private.verified(p_user) or not noxu_private.has_photo(p_user)) then raise exception using errcode='22023',message='profile_photo_required'; end if;
 if p_state='approved' and not exists(select 1 from public.beta_access where user_id=p_user and state='approved') and (select count(*) from public.beta_access where state='approved')>=50 then raise exception using errcode='P0001',message='beta_full'; end if;
 insert into public.safety_audit(staff_id,action,target_id) values(auth.uid(),'access_'||p_state,p_user);
 insert into public.beta_access(user_id,state) values(p_user,p_state) on conflict(user_id) do update set state=excluded.state,updated_at=now();
 if p_state='restricted' then
  update public.plans set status='cancelled',revision=revision+1,updated_at=now() where host_id=p_user and status='published' and starts_at+make_interval(mins=>duration_minutes)+interval '2 hours'>now();
  update public.plan_requests r set state=case when r.guest_id=p_user then 'removed' else 'cancelled' end,decided_at=now()
  where r.state in ('pending','accepted') and exists(select 1 from public.plans p where p.id=r.plan_id and p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours'>now() and (p.host_id=p_user or r.guest_id=p_user));
 end if;
end $$;
create or replace function public.noxu_staff_venues()
returns table(id uuid,name text,city text,locality text,address text,active boolean)
language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return query select v.id,v.name,v.city,v.locality,v.address,v.active from public.approved_venues v order by v.created_at desc limit 200;
end $$;
create or replace function public.noxu_staff_add_venue(p_name text,p_city text,p_locality text,p_address text,p_reviewed boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare out_id uuid;
begin perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_reviewed is distinct from true then raise exception using errcode='22023',message='venue_review_required'; end if;
 insert into public.approved_venues(name,city,locality,address) values(btrim(p_name),p_city,btrim(p_locality),btrim(p_address)) returning id into out_id;
 insert into public.safety_audit(staff_id,action,target_id) values(auth.uid(),'venue_approved',out_id);
 return out_id;
end $$;
create or replace function public.noxu_staff_close_venue(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin perform noxu_private.lock_beta();perform noxu_private.require_admin();
 update public.approved_venues set active=false where id=p_id;
 if not found then raise exception using errcode='22023',message='venue_required'; end if;
 insert into public.safety_audit(staff_id,action,target_id) values(auth.uid(),'venue_disabled',p_id);
 update public.plans set status='cancelled',revision=revision+1,updated_at=now() where venue_id=p_id and status='published' and starts_at+make_interval(mins=>duration_minutes)+interval '2 hours'>now();
 update public.plan_requests r set state='cancelled',decided_at=now() where r.state in ('pending','accepted') and exists(select 1 from public.plans p where p.id=r.plan_id and p.venue_id=p_id and p.status='cancelled');
end $$;
create or replace function public.noxu_staff_reports(p_offset integer,p_closed boolean)
returns table(id uuid,plan_title text,category text,details text,state text,created_at timestamptz,reporter_name text,subject_name text,subject_id uuid,review_note text)
language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return query select r.id,p.title,r.category,r.details,r.state,r.created_at,a.display_name,b.display_name,r.subject,r.review_note
 from public.safety_reports r left join public.plans p on p.id=r.plan_id left join public.profiles a on a.id=r.reporter left join public.profiles b on b.id=r.subject
 where case when p_closed then r.state='closed' else r.state<>'closed' end
 order by case when r.category='threats' then 0 when r.category in ('harassment','sexual_advances','intoxication') then 1 else 2 end,r.created_at
 limit 31 offset greatest(0,least(coalesce(p_offset,0),12000));
end $$;
create or replace function public.noxu_staff_review(p_id uuid,p_state text,p_note text,p_restrict boolean)
returns void language plpgsql security definer set search_path='' as $$
declare r public.safety_reports%rowtype;
begin perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_state is null or p_state not in ('reviewing','closed') or p_note is null or char_length(btrim(p_note)) not between 3 and 500 or p_restrict is null then raise exception using errcode='22023',message='invalid_review'; end if;
 select * into r from public.safety_reports where id=p_id for update;
 if not found or r.state='closed' then raise exception using errcode='P0001',message='report_closed'; end if;
 if p_restrict then
  if r.subject is null then raise exception using errcode='22023',message='subject_unavailable'; end if;
  perform public.noxu_staff_access(r.subject,'restricted');
 end if;
 update public.safety_reports set state=p_state,review_note=btrim(p_note),reviewed_at=now(),reviewed_by=auth.uid() where id=p_id;
 insert into public.safety_audit(staff_id,action,target_id,note) values(auth.uid(),'report_'||p_state,p_id,btrim(p_note));
end $$;
-- Explicit grants. No direct table reads or writes for any application user.
revoke all on all functions in schema noxu_private from public,anon,authenticated;
do $$
declare fn regprocedure;
begin
 for fn in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in (
 'noxu_beta_status','noxu_can_discover','noxu_venues','noxu_host_save','noxu_host_cancel','noxu_host_venue','noxu_plan_host','noxu_plan_join','noxu_request_decide','noxu_request_leave','noxu_plan_participation','noxu_host_requests','noxu_my_requests','noxu_my_request','noxu_meetup','noxu_meetup_members','noxu_check_in','noxu_safety_action','noxu_safety_targets','noxu_blocks','noxu_unblock','noxu_my_reports','noxu_staff_members','noxu_staff_access','noxu_staff_venues','noxu_staff_add_venue','noxu_staff_close_venue','noxu_staff_reports','noxu_staff_review'
 ) loop
  execute format('revoke all on function %s from public,anon,authenticated',fn);
  execute format('grant execute on function %s to authenticated',fn);
 end loop;
end $$;
create or replace function public.noxu_day6_health() returns text language sql stable security invoker set search_path='' as $$ select 'noxu-day6-ok'::text; $$;
revoke all on function public.noxu_day6_health() from public,anon,authenticated;
grant execute on function public.noxu_day6_health() to anon,authenticated;
notify pgrst,'reload schema';
commit;
