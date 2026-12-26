-- Day 9: pilot admission, operational pause, privacy requests and security hardening.
-- Run after Day 8; rerunning preserves settings, admissions and requests.
begin;
create table if not exists public.noxu_pilot_settings (
 singleton boolean primary key default true check(singleton), invite_only boolean not null default false,
 activity_paused boolean not null default false, updated_at timestamptz not null default now()
);
insert into public.noxu_pilot_settings(singleton) values(true) on conflict do nothing;
create table if not exists public.pilot_members (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 admitted_at timestamptz not null default now(), admission_type text not null check(admission_type in ('existing','invite'))
);
create table if not exists public.pilot_invites (
 id uuid primary key default gen_random_uuid(), token_hash text not null unique, hint text not null,
 created_at timestamptz not null default now(), expires_at timestamptz not null,
 created_by uuid references auth.users(id) on delete set null,
 redeemed_by uuid references public.profiles(id) on delete set null, redeemed_at timestamptz, revoked_at timestamptz
);
create table if not exists public.pilot_invite_attempts (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 window_start timestamptz not null default now(), attempts integer not null
);
create table if not exists public.privacy_deletion_requests (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 state text not null check(state in ('pending','reviewing','withdrawn','declined')),
 requested_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 decision_note text check(length(decision_note)<=500)
);
alter table public.noxu_pilot_settings enable row level security;
alter table public.pilot_members enable row level security;
alter table public.pilot_invites enable row level security;
alter table public.pilot_invite_attempts enable row level security;
alter table public.privacy_deletion_requests enable row level security;
revoke all on public.noxu_pilot_settings,public.pilot_members,public.pilot_invites,public.pilot_invite_attempts,public.privacy_deletion_requests from public,anon,authenticated;

create or replace function noxu_private.deletion_pending(p_user uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.privacy_deletion_requests where user_id=p_user and state in ('pending','reviewing'))
$$;
create or replace function noxu_private.eligible(p_user uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select noxu_private.verified(p_user) and noxu_private.has_photo(p_user)
 and not exists(select 1 from public.beta_access where user_id=p_user and state='restricted')
 and not noxu_private.deletion_pending(p_user)
$$;
create or replace function noxu_private.allowed(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select noxu_private.eligible(p_user) and
 (exists(select 1 from public.noxu_pilot_settings where singleton and not invite_only)
 or exists(select 1 from public.pilot_members where user_id=p_user))
$$;
create or replace function noxu_private.admin(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select noxu_private.verified(p_user) and exists(select 1 from public.beta_admins where user_id=p_user)
 and not exists(select 1 from public.beta_access where user_id=p_user and state='restricted')
 and not noxu_private.deletion_pending(p_user)
$$;
create or replace function noxu_private.accepting() returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.noxu_pilot_settings where singleton and not activity_paused) then raise exception using errcode='P0001',message='pilot_paused';end if;
end $$;
create or replace function public.noxu_confirmed_session() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and not coalesce(is_anonymous,false))
$$;
create or replace function public.noxu_pilot_status() returns table(invite_only boolean,admitted boolean,activity_paused boolean,deletion_pending boolean)
language sql stable security definer set search_path='' as $$
 select s.invite_only,exists(select 1 from public.pilot_members where user_id=auth.uid()),s.activity_paused,noxu_private.deletion_pending(auth.uid())
 from public.noxu_pilot_settings s where s.singleton and noxu_private.verified(auth.uid())
$$;
create or replace function public.noxu_claim_invite(p_code text,p_ack boolean) returns text language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); tries integer; inv uuid; normalized text;
begin
 perform noxu_private.lock_beta();
 if not noxu_private.eligible(actor) then return 'ineligible';end if;
 if not exists(select 1 from public.noxu_pilot_settings where singleton and invite_only) or exists(select 1 from public.pilot_members where user_id=actor) then return 'already';end if;
 if p_ack is distinct from true then return 'ack_required';end if;
 insert into public.pilot_invite_attempts(user_id,attempts) values(actor,1)
 on conflict(user_id) do update set attempts=case when pilot_invite_attempts.window_start<=now()-interval '15 minutes' then 1 else least(pilot_invite_attempts.attempts+1,6) end,
 window_start=case when pilot_invite_attempts.window_start<=now()-interval '15 minutes' then now() else pilot_invite_attempts.window_start end returning attempts into tries;
 if tries>5 then return 'limited';end if;
 normalized:=lower(btrim(coalesce(p_code,'')));
 if length(normalized)<>35 or normalized!~'^nx-[0-9a-f]{32}$' then return 'invalid';end if;
 select id into inv from public.pilot_invites where token_hash=encode(sha256(convert_to(normalized,'UTF8')),'hex') and expires_at>now() and redeemed_at is null and revoked_at is null for update;
 if not found then return 'invalid';end if;
 insert into public.pilot_members(user_id,admission_type) values(actor,'invite');
 update public.pilot_invites set redeemed_by=actor,redeemed_at=now() where id=inv;
 delete from public.pilot_invite_attempts where user_id=actor;
 return 'admitted';
end $$;
create or replace function public.noxu_staff_pilot_settings(p_invite_only boolean,p_paused boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_invite_only is null or p_paused is null then raise exception using errcode='22023',message='invalid_settings';end if;
 -- Preserve eligible existing accounts whenever converting open development to invite-only.
 if p_invite_only and exists(select 1 from public.noxu_pilot_settings where singleton and not invite_only) then
  insert into public.pilot_members(user_id,admission_type) select p.id,'existing' from public.profiles p where noxu_private.eligible(p.id) on conflict do nothing;
 end if;
 update public.noxu_pilot_settings set invite_only=p_invite_only,activity_paused=p_paused,updated_at=now() where singleton;
 insert into public.safety_audit(staff_id,action,note) values(auth.uid(),'pilot_settings',jsonb_build_object('invite_only',p_invite_only,'paused',p_paused)::text);
end $$;
create or replace function public.noxu_staff_create_invite() returns text language plpgsql security definer set search_path='' as $$
declare code text; inv uuid;
begin
 perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if not exists(select 1 from public.noxu_pilot_settings where singleton and invite_only) then raise exception using errcode='P0001',message='invite_mode_required';end if;
 if (select count(*) from public.pilot_invites where expires_at>now() and redeemed_at is null and revoked_at is null)>=100 then raise exception using errcode='P0001',message='invite_limit';end if;
 code:='nx-'||replace(gen_random_uuid()::text,'-','');
 insert into public.pilot_invites(token_hash,hint,expires_at,created_by)
 values(encode(sha256(convert_to(code,'UTF8')),'hex'),right(code,6),now()+interval '7 days',auth.uid()) returning id into inv;
 insert into public.safety_audit(staff_id,action,target_id) values(auth.uid(),'invite_created',inv);
 return code;
end $$;
create or replace function public.noxu_staff_revoke_invite(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin perform noxu_private.lock_beta();perform noxu_private.require_admin();
 update public.pilot_invites set revoked_at=now() where id=p_id and redeemed_at is null and revoked_at is null and expires_at>now();
 if not found then raise exception using errcode='P0001',message='invite_closed';end if;
 insert into public.safety_audit(staff_id,action,target_id) values(auth.uid(),'invite_revoked',p_id);
end $$;
create or replace function public.noxu_staff_pilot() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return jsonb_build_object('settings',(select to_jsonb(s)-'singleton' from public.noxu_pilot_settings s where singleton),
 'eligible',(select count(*) from public.profiles p where noxu_private.allowed(p.id)),
 'admitted',(select count(*) from public.pilot_members),
 'active_invites',(select count(*) from public.pilot_invites where expires_at>now() and redeemed_at is null and revoked_at is null),
 'open_reports',(select count(*) from public.safety_reports where state<>'closed'),
 'privacy_requests',(select count(*) from public.privacy_deletion_requests where state in ('pending','reviewing')),
 'invites',(select coalesce(jsonb_agg(to_jsonb(i) order by i.created_at desc),'[]'::jsonb) from
 (select id,hint,created_at,expires_at,redeemed_at,revoked_at from public.pilot_invites order by (expires_at>now() and redeemed_at is null and revoked_at is null) desc,created_at desc limit 150)i));
end $$;

-- Deletion request immediately ends affected current plans; it is not a misconduct restriction.
create or replace function public.noxu_my_privacy() returns table(state text,requested_at timestamptz,updated_at timestamptz,decision_note text)
language sql stable security definer set search_path='' as $$
 select r.state,r.requested_at,r.updated_at,r.decision_note from public.privacy_deletion_requests r where r.user_id=auth.uid() and noxu_private.verified(auth.uid())
$$;
create or replace function public.noxu_request_deletion(p_confirm boolean) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 perform noxu_private.lock_beta();
 if not noxu_private.verified(actor) or p_confirm is distinct from true then raise exception using errcode='42501',message='confirmation_required';end if;
 if exists(select 1 from public.beta_admins where user_id=actor) then raise exception using errcode='42501',message='staff_protected';end if;
 if noxu_private.deletion_pending(actor) then return;end if;
 insert into public.privacy_deletion_requests(user_id,state) values(actor,'pending') on conflict(user_id) do update set state='pending',requested_at=now(),updated_at=now(),decision_note=null;
 update public.plans set status='cancelled',revision=revision+1,updated_at=now() where host_id=actor and status='published' and starts_at+make_interval(mins=>duration_minutes)+interval '2 hours'>now();
 update public.plan_requests r set state=case when r.guest_id=actor then 'removed' else 'cancelled' end,decided_at=now()
 where r.state in ('pending','accepted') and exists(select 1 from public.plans p where p.id=r.plan_id and p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours'>now() and (p.host_id=actor or r.guest_id=actor));
end $$;
create or replace function public.noxu_withdraw_deletion() returns void language plpgsql security definer set search_path='' as $$
begin perform noxu_private.lock_beta();
 if not noxu_private.verified(auth.uid()) then raise exception using errcode='42501',message='profile_required';end if;
 update public.privacy_deletion_requests set state='withdrawn',updated_at=now() where user_id=auth.uid() and state='pending';
 if not found then raise exception using errcode='P0001',message='privacy_closed';end if;
end $$;
create or replace function public.noxu_staff_privacy(p_offset integer) returns table(user_id uuid,display_name text,email text,state text,requested_at timestamptz,decision_note text)
language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return query select p.id,p.display_name,u.email::text,r.state,r.requested_at,r.decision_note from public.privacy_deletion_requests r join public.profiles p on p.id=r.user_id join auth.users u on u.id=p.id where r.state in ('pending','reviewing') order by r.requested_at,p.id limit 31 offset greatest(0,least(coalesce(p_offset,0),12000));
end $$;
create or replace function public.noxu_staff_privacy_review(p_user uuid,p_decision text,p_note text) returns void language plpgsql security definer set search_path='' as $$
begin perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_decision is null or p_decision not in ('reviewing','declined') or p_note is null or length(btrim(p_note)) not between 3 and 500 then raise exception using errcode='22023',message='invalid_review';end if;
 update public.privacy_deletion_requests set state=p_decision,updated_at=now(),decision_note=btrim(p_note) where user_id=p_user and state in ('pending','reviewing');
 if not found then raise exception using errcode='P0001',message='privacy_closed';end if;
 insert into public.safety_audit(staff_id,action,target_id) values(auth.uid(),'privacy_'||p_decision,p_user);
end $$;

-- Bounded self-service export. Do not include other members' profiles, reports about the caller,
-- staff case notes, provider credentials, invite hashes or copied evidence.
create or replace function public.noxu_account_export() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not noxu_private.verified(actor) then raise exception using errcode='42501',message='profile_required';end if;
 return jsonb_build_object('exported_at',now(),'format_version',1,'row_limit_per_list',500,
 'profile',(select to_jsonb(p) from public.profiles p where id=actor),
 'email',(select email from auth.users where id=actor),
 'pilot_membership',(select to_jsonb(m)-'user_id' from public.pilot_members m where user_id=actor),
 'access',(select to_jsonb(a)-'user_id' from public.beta_access a where user_id=actor),
 'deletion_request',(select to_jsonb(r)-'user_id' from public.privacy_deletion_requests r where user_id=actor),
 'waitlist',(select joined_at from public.waitlist where user_id=actor),
 'hosted_plans',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (select * from public.plans where host_id=actor order by created_at desc limit 500)t),
 'requests',(select coalesce(jsonb_agg(to_jsonb(t)-'guest_id'),'[]'::jsonb) from (select * from public.plan_requests where guest_id=actor order by requested_at desc limit 500)t),
 'saved_plans',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from (select * from public.saved_plans where user_id=actor limit 500)t),
 'sent_messages',(select coalesce(jsonb_agg(to_jsonb(t)-'sender_id'-'client_nonce'),'[]'::jsonb) from (select * from public.plan_messages where sender_id=actor order by created_at desc limit 500)t),
 'feedback',(select coalesce(jsonb_agg(to_jsonb(t)-'reviewer'-'host_id'),'[]'::jsonb) from (select * from public.meetup_feedback where reviewer=actor order by created_at desc limit 500)t),
 'reports_submitted',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (select id,plan_id,category,details,state,created_at from public.safety_reports where reporter=actor order by created_at desc limit 500)t),
 'appeals',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'-'reviewed_by'),'[]'::jsonb) from (select * from public.access_appeals where user_id=actor order by created_at desc limit 500)t),
 'blocks',(select coalesce(jsonb_agg(to_jsonb(t)-'blocker'-'blocked'),'[]'::jsonb) from (select * from public.member_blocks where blocker=actor order by created_at desc limit 500)t),
 'notifications',(select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from (select id,plan_id,kind,created_at,read_at from public.noxu_notifications where recipient=actor and (kind not in ('safety_report','appeal_new') or noxu_private.admin(actor)) order by created_at desc limit 500)t)
 );
end $$;

-- Keep existing RPC signatures and permissions; enforce pause inside the transaction lock.
create or replace function public.noxu_host_save(p_id uuid,p_revision integer,p_payload jsonb,p_publish boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); v public.approved_venues%rowtype; old public.plans%rowtype; new_id uuid; start_at timestamptz; end_at timestamptz; cap integer; dur integer;
begin
 perform noxu_private.lock_beta(); perform noxu_private.actor_allowed();
 if p_publish then perform noxu_private.accepting();end if;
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
create or replace function public.noxu_plan_join(p_id uuid,p_intro text,p_consent text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); p public.plans%rowtype; rid uuid;
begin
 perform noxu_private.lock_beta();perform noxu_private.actor_allowed();perform noxu_private.accepting();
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
 perform noxu_private.actor_allowed();perform noxu_private.accepting();
 if p.starts_at<=now() or not noxu_private.live(p_id) or not noxu_private.allowed(r.guest_id) or noxu_private.conflict(p_id,r.guest_id) then raise exception using errcode='P0001',message='request_unavailable'; end if;
 if noxu_private.headcount(p_id)>=p.capacity then raise exception using errcode='P0001',message='plan_full'; end if;
 update public.plan_requests set state='accepted',decided_at=now(),approved_at=now() where id=r.id;
end $$;
create or replace function public.noxu_staff_access(p_user uuid,p_state text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_state is null or p_state not in ('approved','restricted') or not exists(select 1 from public.profiles where id=p_user) then raise exception using errcode='22023',message='invalid_access'; end if;
 if p_state='restricted' and exists(select 1 from public.beta_admins where user_id=p_user) then raise exception using errcode='42501',message='staff_protected';end if;
 -- Restoring a restricted account does not bypass email, age or photo checks.
 if p_state='approved' and not exists(select 1 from public.beta_access where user_id=p_user and state='restricted') then return; end if;
 insert into public.safety_audit(staff_id,action,target_id) values(auth.uid(),'access_'||p_state,p_user);
 insert into public.beta_access(user_id,state) values(p_user,p_state) on conflict(user_id) do update set state=excluded.state,updated_at=now();
 if p_state='restricted' then
  update public.plans set status='cancelled',revision=revision+1,updated_at=now() where host_id=p_user and status='published' and starts_at+make_interval(mins=>duration_minutes)+interval '2 hours'>now();
  update public.plan_requests r set state=case when r.guest_id=p_user then 'removed' else 'cancelled' end,decided_at=now()
  where r.state in ('pending','accepted') and exists(select 1 from public.plans p where p.id=r.plan_id and p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours'>now() and (p.host_id=p_user or r.guest_id=p_user));
 end if;
end $$;

-- Restrictive RLS is AND-ed with existing owner-only policies; no new access grant.
drop policy if exists noxu_confirmed_profile on public.profiles;
create policy noxu_confirmed_profile on public.profiles as restrictive for all to authenticated using ((select public.noxu_confirmed_session())) with check ((select public.noxu_confirmed_session()));
drop policy if exists noxu_confirmed_waitlist on public.waitlist;
create policy noxu_confirmed_waitlist on public.waitlist as restrictive for all to authenticated using ((select public.noxu_confirmed_session())) with check ((select public.noxu_confirmed_session()));
drop policy if exists noxu_confirmed_saved on public.saved_plans;
create policy noxu_confirmed_saved on public.saved_plans as restrictive for all to authenticated using ((select public.noxu_confirmed_session())) with check ((select public.noxu_confirmed_session()));
drop policy if exists noxu_confirmed_avatar on storage.objects;
create policy noxu_confirmed_avatar on storage.objects as restrictive for all to authenticated using (bucket_id<>'noxu-avatars' or (select public.noxu_confirmed_session())) with check (bucket_id<>'noxu-avatars' or (select public.noxu_confirmed_session()));
create or replace function noxu_private.safe_name(p_name text) returns text language sql immutable set search_path='' as $$
 select case when p_name is null then null when p_name ~* 'https?://|www\.|@|[0-9][0-9 ()+.-]{8,}[0-9]|[[:cntrl:]]' then 'Noxu member' else p_name end
$$;
create or replace function noxu_private.validate_name() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.display_name is distinct from noxu_private.safe_name(new.display_name) then raise exception using errcode='22023',message='no_contacts';end if;
 return new;
end $$;
drop trigger if exists noxu_name_guard on public.profiles;
create trigger noxu_name_guard before insert or update of display_name on public.profiles for each row execute function noxu_private.validate_name();
create or replace function public.noxu_plan_host(p_id uuid) returns table(display_name text,is_host boolean)
language sql stable security definer set search_path='' as $$
 select noxu_private.safe_name(h.display_name),p.host_id=auth.uid() from public.plans p join public.profiles h on h.id=p.host_id
 where p.id=p_id and public.noxu_can_discover(p_id)
$$;
create or replace function public.noxu_host_requests(p_id uuid)
returns table(request_id uuid,display_name text,introduction text,state text,requested_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.id,noxu_private.safe_name(pr.display_name),r.introduction,r.state,r.requested_at
 from public.plan_requests r join public.plans p on p.id=r.plan_id join public.profiles pr on pr.id=r.guest_id
 where p.id=p_id and p.host_id=auth.uid() and noxu_private.allowed(auth.uid())
 and not noxu_private.blocked(p.host_id,r.guest_id)
 order by case r.state when 'pending' then 0 when 'accepted' then 1 else 2 end,r.requested_at
 limit 100
$$;
create or replace function public.noxu_meetup(p_id uuid)
returns table(plan_id uuid,title text,starts_at timestamptz,duration_minutes integer,status text,capacity integer,confirmed integer,ready boolean,venue_name text,venue_address text,host_name text,is_host boolean,check_in text)
language sql stable security definer set search_path='' as $$
 select p.id,p.title,p.starts_at,p.duration_minutes,p.status,p.capacity,noxu_private.headcount(p.id),
 noxu_private.live(p.id) and noxu_private.group_ready(p.id),
 case when noxu_private.live(p.id) and now()<=p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours' then v.name end,
 case when noxu_private.live(p.id) and now()<=p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours' then v.address end,
 noxu_private.safe_name(h.display_name),p.host_id=auth.uid(),case when p.host_id=auth.uid() then hc.state else r.check_in end
 from public.plans p join public.profiles h on h.id=p.host_id left join public.approved_venues v on v.id=p.venue_id
 left join public.plan_requests r on r.plan_id=p.id and r.guest_id=auth.uid()
 left join public.host_checkins hc on hc.plan_id=p.id
 where p.id=p_id and noxu_private.allowed(auth.uid()) and not noxu_private.conflict(p.id,auth.uid())
 and (p.host_id=auth.uid() or (r.state='accepted' and noxu_private.live(p.id)))
$$;
create or replace function public.noxu_meetup_members(p_id uuid)
returns table(request_id uuid,display_name text)
language sql stable security definer set search_path='' as $$
 select r.id,noxu_private.safe_name(h.display_name) from public.plan_requests r join public.profiles h on h.id=r.guest_id
 where r.plan_id=p_id and r.state='accepted' and r.guest_id<>auth.uid() and noxu_private.allowed(r.guest_id)
 and not noxu_private.blocked(r.guest_id,auth.uid()) and exists(select 1 from public.noxu_meetup(p_id) m where m.status='published' and m.venue_name is not null)
 order by r.approved_at
$$;
create or replace function public.noxu_safety_targets(p_id uuid)
returns table(request_id uuid,display_name text,state text)
language sql stable security definer set search_path='' as $$
 select r.id,noxu_private.safe_name(h.display_name),r.state from public.plan_requests r join public.profiles h on h.id=r.guest_id join public.plans p on p.id=r.plan_id
 where r.plan_id=p_id and r.guest_id<>auth.uid() and (p.host_id=auth.uid() or (r.approved_at is not null and exists(select 1 from public.plan_requests me where me.plan_id=p_id and me.guest_id=auth.uid() and me.approved_at is not null and (me.state='accepted' or me.decided_at>=r.approved_at) and (r.state='accepted' or r.decided_at>=me.approved_at))))
 and noxu_private.verified(auth.uid()) order by r.requested_at limit 100
$$;
create or replace function public.noxu_blocks()
returns table(id uuid,display_name text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select b.id,noxu_private.safe_name(p.display_name),b.created_at from public.member_blocks b join public.profiles p on p.id=b.blocked where b.blocker=auth.uid() order by b.created_at desc
$$;
create or replace function public.noxu_chat_snapshot(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); mode text; result jsonb; p public.plans%rowtype;
begin
 mode:=noxu_private.chat_mode(p_id,actor);
 if mode is null then raise exception using errcode='42501',message='chat_unavailable'; end if;
 select * into p from public.plans where id=p_id;
 if mode in ('open','read_only') then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at,q.id),'[]'::jsonb) into result from (
   select m.id,m.body,m.created_at,coalesce(noxu_private.safe_name(u.display_name),'Former member') as sender_name,coalesce(m.sender_id=actor,false) as own
   from public.plan_messages m left join public.profiles u on u.id=m.sender_id
   where m.plan_id=p_id and noxu_private.can_read_message(m.id,actor)
   order by m.created_at desc,m.id desc limit 100
  ) q;
 else result:='[]'::jsonb; end if;
 return jsonb_build_object('plan_id',p.id,'title',p.title,'starts_at',p.starts_at,'mode',mode,'confirmed',noxu_private.headcount(p_id),'capacity',p.capacity,'messages',result);
end $$;

create index if not exists noxu_privacy_queue on public.privacy_deletion_requests(state,requested_at);
create index if not exists noxu_inbox_unread on public.noxu_notifications(recipient) where read_at is null;
create index if not exists noxu_reports_reporter on public.safety_reports(reporter,created_at desc);
create index if not exists noxu_feedback_reviewer on public.meetup_feedback(reviewer,created_at desc);
create or replace function noxu_private.prune_day9() returns void language plpgsql security definer set search_path='' as $$
begin
 delete from public.pilot_invite_attempts where window_start<now()-interval '1 day';
 delete from public.pilot_invites where expires_at<now()-interval '30 days';
end $$;
revoke all on all functions in schema noxu_private from public,anon,authenticated;
do $$
declare fn regprocedure;
begin
 for fn in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in (
 'noxu_confirmed_session','noxu_pilot_status','noxu_claim_invite','noxu_staff_pilot_settings','noxu_staff_create_invite','noxu_staff_revoke_invite','noxu_staff_pilot','noxu_my_privacy','noxu_request_deletion','noxu_withdraw_deletion','noxu_staff_privacy','noxu_staff_privacy_review','noxu_account_export'
 ) loop
 execute format('revoke all on function %s from public,anon,authenticated',fn);
 execute format('grant execute on function %s to authenticated',fn);
 end loop;
end $$;
create or replace function public.noxu_day9_health() returns text language sql stable security invoker set search_path='' as $$ select 'noxu-day9-ok'::text $$;
revoke all on function public.noxu_day9_health() from public,anon,authenticated;
grant execute on function public.noxu_day9_health() to anon,authenticated;
notify pgrst, 'reload schema';
commit;
