-- Day 8: public-place discovery, private post-meet feedback and restriction appeals.
-- Apply after Day 7. Existing plans, venues, accounts, chats and restrictions are retained.
begin;
alter table public.approved_venues add column if not exists source text not null default 'legacy_reviewed' check(source in ('legacy_reviewed','host_added'));
alter table public.approved_venues add column if not exists kind text not null default 'Other staffed public venue' check(kind in ('Cafe or restaurant','Cinema','Shopping centre','Sports venue','Museum or gallery','Public event venue','Staffed recreation centre','Other staffed public venue'));
alter table public.approved_venues add column if not exists created_by uuid references public.profiles(id) on delete set null;
create index if not exists noxu_venue_city_active on public.approved_venues(city,active);
create index if not exists noxu_venue_creator on public.approved_venues(created_by,created_at);
create or replace function noxu_private.venue_norm(s text) returns text language sql immutable set search_path='' as $$
 select lower(regexp_replace(btrim(coalesce(s,'')),'[^[:alnum:]]+','','g'))
$$;
create or replace function noxu_private.resolve_venue(p_payload jsonb,p_publish boolean) returns public.approved_venues
language plpgsql security definer set search_path='' as $$
declare v public.approved_venues%rowtype; n text; c text; l text; a text; k text; input jsonb;
begin
 if p_publish and p_payload->'venue_consent' is distinct from 'true'::jsonb then raise exception using errcode='22023',message='public_venue_consent'; end if;
 if nullif(p_payload->>'venue_id','') is not null then
  select * into v from public.approved_venues where id=(p_payload->>'venue_id')::uuid and active;
  if not found then raise exception using errcode='22023',message='venue_unavailable'; end if; return v;
 end if;
 input:=p_payload->'venue_input';
 if input is null or input='null'::jsonb then
  if p_publish then raise exception using errcode='22023',message='venue_required'; end if; return v;
 end if;
 if p_payload->'venue_consent' is distinct from 'true'::jsonb then raise exception using errcode='22023',message='public_venue_consent'; end if;
 if jsonb_typeof(input)<>'object' then raise exception using errcode='22023',message='invalid_venue'; end if;
 n:=btrim(input->>'name');c:=btrim(input->>'city');l:=btrim(input->>'locality');a:=btrim(input->>'address');k:=btrim(input->>'kind');
 if n is null or length(n) not between 2 and 100 or c is null or c not in ('Chandigarh','Mohali','Panchkula','Kharar') or l is null or length(l) not between 2 and 100 or a is null or length(a) not between 5 and 200 or k is null or k not in ('Cafe or restaurant','Cinema','Shopping centre','Sports venue','Museum or gallery','Public event venue','Staffed recreation centre','Other staffed public venue') then raise exception using errcode='22023',message='invalid_venue'; end if;
 if concat_ws(' ',n,l,a) ~* 'https?://|www\.|[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}|[0-9][0-9 ()+.-]{8,}[0-9]' then raise exception using errcode='22023',message='no_contacts'; end if;
 if concat_ws(' ',n,l,a) ~* '(^|[^[:alnum:]])(private residence|private home|my home|house no|flat[[:space:]]*[0-9]|apartment[[:space:]]*[0-9]|hotel room|room[[:space:]]*[0-9]|isolated location|residential address)([^[:alnum:]]|$)' then raise exception using errcode='22023',message='invalid_venue'; end if;
 -- A disabled name at the same area/address may not be re-added with cosmetic edits.
 if exists(select 1 from public.approved_venues x where not x.active and x.city=c and noxu_private.venue_norm(x.name)=noxu_private.venue_norm(n)
 and (noxu_private.venue_norm(x.address)=noxu_private.venue_norm(a) or noxu_private.venue_norm(x.locality)=noxu_private.venue_norm(l))) then raise exception using errcode='22023',message='venue_unavailable';end if;
 -- Prefer a disabled match so exact re-creation does not bypass moderation.
 select * into v from public.approved_venues x where x.city=c and
  noxu_private.venue_norm(x.name)=noxu_private.venue_norm(n) and noxu_private.venue_norm(x.address)=noxu_private.venue_norm(a)
 order by x.active asc,x.created_at asc limit 1;
 if found then
  if not v.active then raise exception using errcode='22023',message='venue_unavailable'; end if; return v;
 end if;
 if (select count(*) from public.approved_venues where created_by=auth.uid() and created_at>now()-interval '24 hours')>=5 then raise exception using errcode='P0001',message='venue_limit'; end if;
 insert into public.approved_venues(name,city,locality,address,kind,source,created_by) values(n,c,l,a,k,'host_added',auth.uid()) returning * into v;
 return v;
end $$;
create or replace function public.noxu_venue_search(p_query text,p_city text)
returns table(id uuid,name text,city text,locality text,address text,kind text,source text)
language plpgsql stable security definer set search_path='' as $$
begin
 perform noxu_private.actor_allowed();
 if p_city is null or p_city not in ('Chandigarh','Mohali','Panchkula','Kharar') or p_query is null or length(btrim(p_query)) not between 2 and 100 then raise exception using errcode='22023',message='invalid_venue_search'; end if;
 return query select v.id,v.name,v.city,v.locality,v.address,v.kind,v.source from public.approved_venues v
 where v.city=p_city and v.active and (v.source='legacy_reviewed' or v.created_by=auth.uid() or exists(select 1 from public.plans p where p.venue_id=v.id and p.host_consented_at is not null)) and position(lower(btrim(p_query)) in lower(v.name||' '||v.locality||' '||v.address))>0
 order by v.name,v.id limit 12;
end $$;
create or replace function public.noxu_host_venue_details(p_id uuid)
returns table(id uuid,name text,city text,locality text,address text,kind text,source text,active boolean)
language sql stable security definer set search_path='' as $$
 select v.id,v.name,v.city,v.locality,v.address,v.kind,v.source,v.active from public.plans p join public.approved_venues v on v.id=p.venue_id
 where p.id=p_id and p.host_id=auth.uid()
$$;
create or replace function public.noxu_plan_venue_source(p_id uuid) returns text language sql stable security definer set search_path='' as $$
 select v.source from public.plans p join public.approved_venues v on v.id=p.venue_id where p.id=p_id and public.noxu_can_discover(p_id)
$$;
-- Only the server makes optional external requests. Bound calls at DB level as well.
create table if not exists public.venue_search_quota (
 actor_id uuid not null references public.profiles(id) on delete cascade,
 day date not null, count integer not null default 0 check(count between 0 and 20),primary key(actor_id,day)
);
alter table public.venue_search_quota enable row level security;
revoke all on public.venue_search_quota from public,anon,authenticated;
create or replace function public.noxu_venue_search_quota() returns boolean
language plpgsql security definer set search_path='' as $$
declare d date:=(now() at time zone 'UTC')::date;
begin
 perform noxu_private.actor_allowed();perform noxu_private.lock_beta();
 delete from public.venue_search_quota where day<d-2;
 if (select coalesce(sum(count),0) from public.venue_search_quota where day=d)>=1000 then return false; end if;
 insert into public.venue_search_quota(actor_id,day,count) values(auth.uid(),d,1)
 on conflict(actor_id,day) do update set count=public.venue_search_quota.count+1 where public.venue_search_quota.count<20;
 return found;
end $$;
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
 v:=noxu_private.resolve_venue(p_payload,p_publish);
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
-- Remove the manual catalogue workflow; retain only incident-scoped venue disabling.
alter table public.safety_reports add column if not exists reported_venue_id uuid references public.approved_venues(id) on delete set null;
create or replace function noxu_private.capture_reported_venue() returns trigger language plpgsql set search_path='' as $$
begin
 if new.category='unsafe_venue' then select p.venue_id into new.reported_venue_id from public.plans p where p.id=new.plan_id; end if;
 return new;
end $$;
drop trigger if exists noxu_reported_venue on public.safety_reports;
create trigger noxu_reported_venue before insert on public.safety_reports for each row execute function noxu_private.capture_reported_venue();
revoke execute on function public.noxu_venues(),public.noxu_staff_add_venue(text,text,text,text,boolean),public.noxu_staff_venues(),public.noxu_staff_close_venue(uuid) from public,anon,authenticated;
create or replace function public.noxu_staff_disable_reported_venue(p_report uuid,p_note text) returns void
language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_note is null or length(btrim(p_note)) not between 3 and 500 then raise exception using errcode='22023',message='invalid_review';end if;
 select r.reported_venue_id into v_id from public.safety_reports r where r.id=p_report and r.category='unsafe_venue' and r.state<>'closed';
 if v_id is null then raise exception using errcode='22023',message='venue_unavailable';end if;
 perform public.noxu_staff_close_venue(v_id);
 insert into public.safety_audit(staff_id,action,target_id,note) values(auth.uid(),'reported_venue_disabled',p_report,btrim(p_note));
end $$;

-- Preserve actual self-recorded arrival even after the user checks out.
alter table public.plan_requests add column if not exists arrived_at timestamptz;
alter table public.host_checkins add column if not exists arrived_at timestamptz;
update public.plan_requests set arrived_at=check_in_at where arrived_at is null and check_in='arrived';
update public.host_checkins set arrived_at=checked_at where arrived_at is null and state='arrived';
create or replace function noxu_private.guest_arrival() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and old.arrived_at is not null then new.arrived_at:=old.arrived_at;
 elsif new.check_in='arrived' and new.check_in_at is not null then new.arrived_at:=new.check_in_at; end if;
 return new;
end $$;
create or replace function noxu_private.host_arrival() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and old.arrived_at is not null then new.arrived_at:=old.arrived_at;
 elsif new.state='arrived' then new.arrived_at:=new.checked_at; end if;
 return new;
end $$;
drop trigger if exists noxu_guest_arrival on public.plan_requests;
create trigger noxu_guest_arrival before insert or update on public.plan_requests for each row execute function noxu_private.guest_arrival();
drop trigger if exists noxu_host_arrival on public.host_checkins;
create trigger noxu_host_arrival before insert or update on public.host_checkins for each row execute function noxu_private.host_arrival();
-- New arrivals must be recorded during the actual meetup window; checkout remains available for two hours.
create or replace function public.noxu_check_in(p_id uuid,p_state text)
returns void language plpgsql security definer set search_path='' as $$
declare m record;
begin
 perform noxu_private.lock_beta();
 if p_state not in ('arrived','left') or p_state is null then raise exception using errcode='22023',message='invalid_checkin'; end if;
 select * into m from public.noxu_meetup(p_id);
 if not found or m.status<>'published' or m.venue_name is null or now()<m.starts_at-interval '30 minutes' or now()>m.starts_at+make_interval(mins=>m.duration_minutes)+interval '2 hours' or (p_state='arrived' and (not m.ready or now()>m.starts_at+make_interval(mins=>m.duration_minutes))) then raise exception using errcode='P0001',message='checkin_unavailable'; end if;
 if m.is_host then insert into public.host_checkins(plan_id,state) values(p_id,p_state) on conflict(plan_id) do update set state=excluded.state,checked_at=now();
 else update public.plan_requests set check_in=p_state,check_in_at=now() where plan_id=p_id and guest_id=auth.uid() and state='accepted'; end if;
end $$;

create table if not exists public.meetup_feedback (
 plan_id uuid not null references public.plans(id) on delete cascade,
 reviewer uuid not null references public.profiles(id) on delete cascade,
 host_id uuid not null references public.profiles(id) on delete cascade,
 stars integer not null check(stars between 1 and 5),
 comfortable boolean not null, boundaries boolean not null, again boolean not null,
 created_at timestamptz not null default now(), primary key(plan_id,reviewer),check(reviewer<>host_id)
);
alter table public.meetup_feedback enable row level security;
revoke all on public.meetup_feedback from public,anon,authenticated;
create index if not exists noxu_feedback_host on public.meetup_feedback(host_id,created_at desc);
create or replace function noxu_private.feedback_eligible(p_id uuid,p_actor uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select noxu_private.verified(p_actor) and exists(
 select 1 from public.plans p join public.plan_requests r on r.plan_id=p.id and r.guest_id=p_actor
 where p.id=p_id and p.host_id<>p_actor and p.status in ('published','cancelled') and r.approved_at is not null and r.arrived_at is not null
 and p.starts_at+make_interval(mins=>p.duration_minutes)<=now() and p.starts_at+make_interval(mins=>p.duration_minutes)>now()-interval '14 days')
$$;
create or replace function public.noxu_feedback_due() returns table(plan_id uuid) language sql stable security definer set search_path='' as $$
 select r.plan_id from public.plan_requests r where r.guest_id=auth.uid() and noxu_private.feedback_eligible(r.plan_id,auth.uid())
 and not exists(select 1 from public.meetup_feedback f where f.plan_id=r.plan_id and f.reviewer=auth.uid())
 order by r.requested_at desc limit 100
$$;
create or replace function public.noxu_feedback_state(p_id uuid) returns text language sql stable security definer set search_path='' as $$
 select case when exists(select 1 from public.meetup_feedback f where f.plan_id=p_id and f.reviewer=auth.uid()) then 'submitted'
 when noxu_private.feedback_eligible(p_id,auth.uid()) then 'eligible' else 'unavailable' end
$$;
create or replace function public.noxu_submit_feedback(p_id uuid,p_stars integer,p_comfortable boolean,p_boundaries boolean,p_again boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform noxu_private.lock_beta();
 if not noxu_private.feedback_eligible(p_id,auth.uid()) then raise exception using errcode='42501',message='feedback_unavailable';end if;
 if p_stars is null or p_stars not between 1 and 5 or p_comfortable is null or p_boundaries is null or p_again is null then raise exception using errcode='22023',message='invalid_feedback';end if;
 if exists(select 1 from public.meetup_feedback where plan_id=p_id and reviewer=auth.uid()) then raise exception using errcode='P0001',message='feedback_submitted';end if;
 insert into public.meetup_feedback(plan_id,reviewer,host_id,stars,comfortable,boundaries,again)
 select p.id,auth.uid(),p.host_id,p_stars,p_comfortable,p_boundaries,p_again from public.plans p where p.id=p_id;
end $$;
-- Only aggregates of distinct guests, and only via a discoverable plan, not a profile directory.
create or replace function public.noxu_host_trust(p_id uuid)
returns table(rating numeric,reviewers integer,hosted_groups integer)
language sql stable security definer set search_path='' as $$
 with target as (select p.host_id from public.plans p where p.id=p_id and public.noxu_can_discover(p_id)),
 reviews as (select f.reviewer,avg(f.stars) score,count(distinct f.plan_id) plans from public.meetup_feedback f
 join public.plans p on p.id=f.plan_id join target t on t.host_id=f.host_id
 where p.status='published' and f.created_at>now()-interval '365 days' group by f.reviewer),
 meetings as (select count(distinct f.plan_id) n from public.meetup_feedback f join public.plans p on p.id=f.plan_id join target t on t.host_id=f.host_id where p.status='published' and f.created_at>now()-interval '365 days'),
 groups as (select count(*)::integer n from public.plans p join target t on t.host_id=p.host_id join public.host_checkins hc on hc.plan_id=p.id where p.status='published' and p.starts_at+make_interval(mins=>p.duration_minutes)<=now() and hc.arrived_at is not null and (select count(*) from public.plan_requests r where r.plan_id=p.id and r.arrived_at is not null and r.approved_at is not null)>=2)
 select case when (select n from meetings)>=2 and count(*)>=3 then round(avg(reviews.score),1) end,
 case when (select n from meetings)>=2 and count(*)>=3 then count(*)::integer else 0 end,(select n from groups) from reviews
 having exists(select 1 from target)
$$;
-- Exception-only staff view: repeated private concerns, without reviewer identity or text.
create or replace function public.noxu_staff_feedback_signals(p_offset integer)
returns table(host_id uuid,display_name text,concerned_guests integer,meetups integer)
language plpgsql stable security definer set search_path='' as $$
begin
 perform noxu_private.require_admin();
 return query select f.host_id,p.display_name,count(distinct f.reviewer)::integer,count(distinct f.plan_id)::integer
 from public.meetup_feedback f join public.profiles p on p.id=f.host_id
 where f.created_at>now()-interval '90 days' and (not f.comfortable or not f.boundaries)
 group by f.host_id,p.display_name having count(distinct f.reviewer)>=2
 order by count(distinct f.reviewer) desc,f.host_id limit 31 offset greatest(0,least(coalesce(p_offset,0),12000));
end $$;

-- One appeal per restriction version, with a confidential, documented decision.
create table if not exists public.access_appeals (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 restriction_at timestamptz not null,details text not null check(length(btrim(details)) between 10 and 1000),
 state text not null default 'pending' check(state in ('pending','restored','upheld','superseded')),
 created_at timestamptz not null default now(),decided_at timestamptz,decision_note text check(length(decision_note)<=500),
 reviewed_by uuid references auth.users(id) on delete set null, unique(user_id,restriction_at)
);
alter table public.access_appeals enable row level security;
revoke all on public.access_appeals from public,anon,authenticated;
create index if not exists noxu_appeals_queue on public.access_appeals(state,created_at);
create or replace function public.noxu_my_appeal()
returns table(id uuid,state text,created_at timestamptz,decision_note text,can_submit boolean)
language sql stable security definer set search_path='' as $$
 select a.id,a.state,a.created_at,a.decision_note,b.state='restricted' and not exists(select 1 from public.access_appeals x where x.user_id=b.user_id and x.restriction_at=b.updated_at)
 from public.beta_access b left join lateral(select x.id,x.state,x.created_at,x.decision_note from public.access_appeals x where x.user_id=b.user_id order by x.created_at desc,x.id desc limit 1) a on true
 where b.user_id=auth.uid()
$$;
create or replace function public.noxu_submit_appeal(p_details text) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.beta_access%rowtype; out_id uuid;
begin
 perform noxu_private.lock_beta();
 if not noxu_private.verified(auth.uid()) then raise exception using errcode='42501',message='profile_required';end if;
 select * into r from public.beta_access where user_id=auth.uid() and state='restricted';
 if not found then raise exception using errcode='42501',message='appeal_unavailable';end if;
 if p_details is null or length(btrim(p_details)) not between 10 and 1000 then raise exception using errcode='22023',message='invalid_appeal';end if;
 if exists(select 1 from public.access_appeals where user_id=auth.uid() and restriction_at=r.updated_at) then raise exception using errcode='P0001',message='appeal_exists';end if;
 insert into public.access_appeals(user_id,restriction_at,details) values(auth.uid(),r.updated_at,btrim(p_details)) returning id into out_id;
 return out_id;
end $$;
create or replace function public.noxu_staff_appeals(p_offset integer)
returns table(id uuid,display_name text,details text,created_at timestamptz,current_restriction boolean)
language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return query select a.id,p.display_name,a.details,a.created_at,coalesce(b.state='restricted' and b.updated_at=a.restriction_at,false)
 from public.access_appeals a join public.profiles p on p.id=a.user_id left join public.beta_access b on b.user_id=a.user_id
 where a.state='pending' order by a.created_at,a.id limit 31 offset greatest(0,least(coalesce(p_offset,0),12000));
end $$;
create or replace function public.noxu_staff_decide_appeal(p_id uuid,p_decision text,p_note text) returns text
language plpgsql security definer set search_path='' as $$
declare a public.access_appeals%rowtype; outcome text;
begin
 perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_decision is null or p_decision not in ('restored','upheld') or p_note is null or length(btrim(p_note)) not between 3 and 500 then raise exception using errcode='22023',message='invalid_review';end if;
 select * into a from public.access_appeals where id=p_id and state='pending' for update;
 if not found then raise exception using errcode='P0001',message='appeal_closed';end if;
 outcome:=p_decision;
 if not exists(select 1 from public.beta_access b where b.user_id=a.user_id and b.state='restricted' and b.updated_at=a.restriction_at) then outcome:='superseded';
 elsif p_decision='restored' then perform public.noxu_staff_access(a.user_id,'approved');end if;
 update public.access_appeals set state=outcome,decision_note=btrim(p_note),decided_at=now(),reviewed_by=auth.uid() where id=p_id;
 insert into public.safety_audit(staff_id,action,target_id,note) values(auth.uid(),'appeal_'||outcome,p_id,btrim(p_note));
 return outcome;
end $$;
drop function if exists public.noxu_staff_reports(integer,boolean);
create or replace function public.noxu_staff_reports(p_offset integer,p_closed boolean)
returns table(id uuid,plan_title text,category text,details text,state text,created_at timestamptz,reporter_name text,subject_name text,subject_id uuid,review_note text,reported_venue_name text,reported_venue_address text)
language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return query select r.id,p.title,r.category,r.details,r.state,r.created_at,a.display_name,b.display_name,r.subject,r.review_note,v.name,v.address
 from public.safety_reports r left join public.plans p on p.id=r.plan_id left join public.profiles a on a.id=r.reporter left join public.profiles b on b.id=r.subject left join public.approved_venues v on v.id=r.reported_venue_id
 where case when p_closed then r.state='closed' else r.state<>'closed' end
 order by case when r.category='threats' then 0 when r.category in ('harassment','sexual_advances','intoxication') then 1 else 2 end,r.created_at
 limit 31 offset greatest(0,least(coalesce(p_offset,0),12000));
end $$;
-- Confidential, generic in-app appeal updates; no appeal content in the inbox.
alter table public.noxu_notifications drop constraint if exists noxu_notifications_kind_check;
alter table public.noxu_notifications add constraint noxu_notifications_kind_check check(kind in ('request_new','request_accepted','request_rejected','request_ended','plan_cancelled','group_ready','chat','safety_report','report_update','appeal_new','appeal_update'));
create or replace function noxu_private.appeal_notification() returns trigger
language plpgsql security definer set search_path='' as $$
declare staff uuid;
begin
 if tg_op='INSERT' then
  for staff in select a.user_id from public.beta_admins a join public.profiles p on p.id=a.user_id where noxu_private.admin(a.user_id) loop
   perform noxu_private.notify_user(staff,null,'appeal_new','appeal:'||new.id);
  end loop;
 elsif old.state is distinct from new.state then
  perform noxu_private.notify_user(new.user_id,null,'appeal_update','appeal:'||new.id||':'||new.state);
 end if;
 return new;
end $$;
drop trigger if exists noxu_appeal_notification on public.access_appeals;
create trigger noxu_appeal_notification after insert or update of state on public.access_appeals for each row execute function noxu_private.appeal_notification();
create or replace function public.noxu_inbox(p_offset integer)
returns table(id uuid,kind text,plan_id uuid,plan_title text,created_at timestamptz,read_at timestamptz,chat_available boolean)
language sql stable security definer set search_path='' as $$
 select n.id,n.kind,n.plan_id,p.title,n.created_at,n.read_at,
 coalesce(noxu_private.chat_mode(n.plan_id,auth.uid()) in ('open','read_only','waiting'),false)
 from public.noxu_notifications n left join public.plans p on p.id=n.plan_id
 where n.recipient=auth.uid() and n.created_at>now()-interval '30 days'
 and (n.kind not in ('safety_report','appeal_new') or noxu_private.admin(auth.uid()))
 order by n.created_at desc,n.id limit 31 offset greatest(0,least(coalesce(p_offset,0),12000))
$$;
create or replace function public.noxu_inbox_count() returns integer language sql stable security definer set search_path='' as $$
 select count(*)::int from public.noxu_notifications n where n.recipient=auth.uid() and n.read_at is null and n.created_at>now()-interval '30 days'
 and (n.kind not in ('safety_report','appeal_new') or noxu_private.admin(auth.uid()))
$$;
-- Owner-scheduled deletion/redaction; no direct client access. Pending appeals remain for review. Minimal decision metadata retains the one-appeal rule.
create or replace function noxu_private.prune_day8() returns void
language plpgsql security definer set search_path='' as $$
begin
 delete from public.meetup_feedback where created_at<now()-interval '365 days';
 update public.access_appeals set details='Appeal details expired.',decision_note=null,reviewed_by=null where state<>'pending' and decided_at<now()-interval '365 days' and (details<>'Appeal details expired.' or decision_note is not null or reviewed_by is not null);
 delete from public.venue_search_quota where day<(now() at time zone 'UTC')::date-2;
end $$;
revoke all on all functions in schema noxu_private from public,anon,authenticated;
do $$
declare fn regprocedure;
begin
 for fn in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in (
 'noxu_venue_search','noxu_host_venue_details','noxu_plan_venue_source','noxu_venue_search_quota','noxu_host_save','noxu_check_in','noxu_staff_disable_reported_venue','noxu_staff_reports','noxu_feedback_state','noxu_feedback_due','noxu_submit_feedback','noxu_host_trust','noxu_staff_feedback_signals','noxu_my_appeal','noxu_submit_appeal','noxu_staff_appeals','noxu_staff_decide_appeal','noxu_inbox','noxu_inbox_count'
 ) loop execute format('revoke all on function %s from public,anon,authenticated',fn);execute format('grant execute on function %s to authenticated',fn);end loop;
end $$;
create or replace function public.noxu_day8_health() returns text language sql stable set search_path='' as $$select 'noxu-day8-ok'::text$$;
revoke all on function public.noxu_day8_health() from public;
grant execute on function public.noxu_day8_health() to anon,authenticated;
notify pgrst,'reload schema';
commit;
