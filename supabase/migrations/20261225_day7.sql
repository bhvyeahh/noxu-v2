-- Day 7: self-service eligibility, member-only group messaging and an in-app inbox.
-- Run after Day 6. This transaction is safe to rerun on the Day 7 schema.
begin;
create or replace function noxu_private.allowed(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select noxu_private.verified(p_user) and noxu_private.has_photo(p_user)
 and not exists(select 1 from public.beta_access a where a.user_id=p_user and a.state='restricted')
$$;
-- The existing noxu_beta_status derives approved from allowed(); no approval insert is needed.
-- The stored approved state is legacy / restored; explicit restrictions remain effective.
create or replace function public.noxu_staff_members(p_query text,p_offset integer)
returns table(user_id uuid,display_name text,email text,photo_present boolean,verified boolean,state text)
language plpgsql stable security definer set search_path='' as $$
begin perform noxu_private.require_admin();
 return query select p.id,p.display_name,u.email::text,noxu_private.has_photo(p.id),noxu_private.verified(p.id),case when a.state='restricted' then 'restricted' when noxu_private.allowed(p.id) then 'approved' else 'pending' end
 from public.profiles p join auth.users u on u.id=p.id left join public.beta_access a on a.user_id=p.id
 where coalesce(p_query,'')='' or position(lower(left(p_query,100)) in lower(coalesce(u.email,'')||' '||p.display_name))>0
 order by p.created_at desc,p.id limit 31 offset greatest(0,least(coalesce(p_offset,0),12000));
end $$;
create or replace function public.noxu_staff_access(p_user uuid,p_state text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform noxu_private.lock_beta();perform noxu_private.require_admin();
 if p_state is null or p_state not in ('approved','restricted') or not exists(select 1 from public.profiles where id=p_user) then raise exception using errcode='22023',message='invalid_access'; end if;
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

create table if not exists public.plan_messages (
 id uuid primary key default gen_random_uuid(),
 plan_id uuid not null references public.plans(id) on delete cascade,
 sender_id uuid references public.profiles(id) on delete set null,
 client_nonce uuid not null,
 body text not null check(char_length(btrim(body)) between 1 and 600),
 created_at timestamptz not null default now(),
 unique(sender_id,client_nonce)
);
create index if not exists noxu_messages_plan on public.plan_messages(plan_id,created_at desc,id);
create index if not exists noxu_messages_sender on public.plan_messages(sender_id,created_at desc);
create table if not exists public.noxu_notifications (
 id uuid primary key default gen_random_uuid(),
 recipient uuid not null references public.profiles(id) on delete cascade,
 plan_id uuid references public.plans(id) on delete set null,
 kind text not null check(kind in ('request_new','request_accepted','request_rejected','request_ended','plan_cancelled','group_ready','chat','safety_report','report_update')),
 event_key text not null,
 created_at timestamptz not null default now(),read_at timestamptz,
 unique(recipient,event_key)
);
alter table public.noxu_notifications drop constraint if exists noxu_notifications_kind_check;
alter table public.noxu_notifications add constraint noxu_notifications_kind_check check(kind in ('request_new','request_accepted','request_rejected','request_ended','plan_cancelled','group_ready','chat','safety_report','report_update'));
create index if not exists noxu_inbox_recent on public.noxu_notifications(recipient,created_at desc,id);
create table if not exists public.noxu_message_evidence (
 id uuid primary key default gen_random_uuid(),
 report_id uuid not null references public.safety_reports(id) on delete cascade,
 message_id uuid not null,
 author_name text not null,
 body text not null,
 message_at timestamptz not null,
 recorded_at timestamptz not null default now(),
 unique(report_id,message_id)
);
alter table public.plan_messages enable row level security;
alter table public.noxu_notifications enable row level security;
alter table public.noxu_message_evidence enable row level security;
revoke all on public.plan_messages,public.noxu_notifications,public.noxu_message_evidence from public,anon,authenticated;

-- Private helpers: no browser can impersonate a sender, arbitrary recipient or staff member.
create or replace function noxu_private.notify_user(p_user uuid,p_plan uuid,p_kind text,p_key text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_user is null then return; end if;
 insert into public.noxu_notifications(recipient,plan_id,kind,event_key)
 values(p_user,p_plan,p_kind,p_key)
 on conflict(recipient,event_key) do update set created_at=now(),read_at=null
 where excluded.kind='chat';
end $$;

create or replace function noxu_private.request_notification() returns trigger
language plpgsql security definer set search_path='' as $$
declare h uuid; member uuid;
begin
 select host_id into h from public.plans where id=new.plan_id;
 if tg_op='INSERT' then
  perform noxu_private.notify_user(h,new.plan_id,'request_new','request:'||new.id||':new');
 elsif old.state is distinct from new.state then
  if new.state='accepted' then
   perform noxu_private.notify_user(new.guest_id,new.plan_id,'request_accepted','request:'||new.id||':accepted');
   if noxu_private.group_ready(new.plan_id) then
    for member in select h union select r.guest_id from public.plan_requests r where r.plan_id=new.plan_id and r.state='accepted' and noxu_private.allowed(r.guest_id) loop
     perform noxu_private.notify_user(member,new.plan_id,'group_ready','group:'||new.plan_id||':ready');
    end loop;
   end if;
  elsif new.state='rejected' then
   perform noxu_private.notify_user(new.guest_id,new.plan_id,'request_rejected','request:'||new.id||':rejected');
  elsif new.state='withdrawn' then
   perform noxu_private.notify_user(h,new.plan_id,'request_ended','request:'||new.id||':withdrawn');
  elsif new.state='removed' then
   -- Never include who blocked/ reported whom or the reason.
   perform noxu_private.notify_user(new.guest_id,new.plan_id,'request_ended','request:'||new.id||':removed');
  elsif new.state='cancelled' then
   perform noxu_private.notify_user(new.guest_id,new.plan_id,'plan_cancelled','plan:'||new.plan_id||':cancelled');
  end if;
 end if;
 return new;
end $$;
drop trigger if exists noxu_request_notification on public.plan_requests;
create trigger noxu_request_notification after insert or update of state on public.plan_requests for each row execute function noxu_private.request_notification();

create or replace function noxu_private.plan_notification() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status='cancelled' and old.status is distinct from new.status then
  perform noxu_private.notify_user(new.host_id,new.id,'plan_cancelled','plan:'||new.id||':cancelled');
 end if;
 return new;
end $$;
drop trigger if exists noxu_plan_notification on public.plans;
create trigger noxu_plan_notification after update of status on public.plans for each row execute function noxu_private.plan_notification();

create or replace function noxu_private.report_notification() returns trigger
language plpgsql security definer set search_path='' as $$
declare staff uuid;
begin
 if tg_op='INSERT' then
  for staff in select a.user_id from public.beta_admins a join public.profiles p on p.id=a.user_id loop
   perform noxu_private.notify_user(staff,null,'safety_report','report:'||new.id::text);
  end loop;
 elsif old.state is distinct from new.state then
  if new.state='open' then
   for staff in select a.user_id from public.beta_admins a join public.profiles p on p.id=a.user_id loop
    perform noxu_private.notify_user(staff,null,'safety_report','report:'||new.id||':reopened:'||coalesce(old.reviewed_at::text,now()::text));
   end loop;
  end if;
  if new.reporter is not null then
   perform noxu_private.notify_user(new.reporter,null,'report_update','report:'||new.id||':'||new.state);
  end if;
 end if;
 return new;
end $$;
drop trigger if exists noxu_report_notification on public.safety_reports;
create trigger noxu_report_notification after insert or update of state on public.safety_reports for each row execute function noxu_private.report_notification();

-- Chat is only for a real group (minimum 3 eligible currently accepted incl. host).
-- Keep it open to send until expected end + 2h; read-only until expected end + 24h.
-- New guests cannot see messages before their approval time. A removed/blocked/restricted
-- participant immediately loses server access, including to previously loaded conversations.
create or replace function noxu_private.chat_mode(p_plan uuid,p_actor uuid)
returns text language sql stable security definer set search_path='' as $$
 select case
 when not noxu_private.group_ready(p.id) then 'waiting'
 when now()<=p.starts_at+make_interval(mins=>p.duration_minutes)+interval '2 hours' then 'open'
 else 'read_only' end
 from public.plans p
 where p.id=p_plan and noxu_private.allowed(p_actor)
 and noxu_private.live(p.id) and not noxu_private.conflict(p.id,p_actor)
 and now()<=p.starts_at+make_interval(mins=>p.duration_minutes)+interval '24 hours'
 and (p.host_id=p_actor or exists(select 1 from public.plan_requests r where r.plan_id=p.id and r.guest_id=p_actor and r.state='accepted'))
$$;
create or replace function noxu_private.can_read_message(p_message uuid,p_actor uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
 select 1 from public.plan_messages m join public.plans p on p.id=m.plan_id
 where m.id=p_message and m.created_at>=now()-interval '30 days'
 and noxu_private.chat_mode(m.plan_id,p_actor) in ('open','read_only')
 and (m.sender_id is null or not noxu_private.blocked(m.sender_id,p_actor))
 and (p.host_id=p_actor or exists(select 1 from public.plan_requests r where r.plan_id=p.id and r.guest_id=p_actor and r.state='accepted' and r.approved_at<=m.created_at))
 )
$$;
create or replace function public.noxu_chat_rooms()
returns table(plan_id uuid,title text,starts_at timestamptz,mode text,confirmed integer,capacity integer)
language sql stable security definer set search_path='' as $$
 select p.id,p.title,p.starts_at,c.mode,noxu_private.headcount(p.id),p.capacity
 from public.plans p cross join lateral (select noxu_private.chat_mode(p.id,auth.uid()) as mode) c
 where (p.host_id=auth.uid() or exists(select 1 from public.plan_requests r where r.plan_id=p.id and r.guest_id=auth.uid() and r.state='accepted'))
 and c.mode is not null
 order by p.starts_at limit 100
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
   select m.id,m.body,m.created_at,coalesce(u.display_name,'Former member') as sender_name,coalesce(m.sender_id=actor,false) as own
   from public.plan_messages m left join public.profiles u on u.id=m.sender_id
   where m.plan_id=p_id and noxu_private.can_read_message(m.id,actor)
   order by m.created_at desc,m.id desc limit 100
  ) q;
 else result:='[]'::jsonb; end if;
 return jsonb_build_object('plan_id',p.id,'title',p.title,'starts_at',p.starts_at,'mode',mode,'confirmed',noxu_private.headcount(p_id),'capacity',p.capacity,'messages',result);
end $$;
create or replace function public.noxu_chat_send(p_id uuid,p_body text,p_nonce uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); mid uuid; target uuid; p public.plans%rowtype;
begin
 perform noxu_private.lock_beta();
 if noxu_private.chat_mode(p_id,actor) is distinct from 'open' then raise exception using errcode='42501',message='chat_unavailable'; end if;
 if p_nonce is null or p_body is null or char_length(btrim(p_body)) not between 1 and 600 then raise exception using errcode='22023',message='invalid_message'; end if;
 if p_body ~* 'https?://|www\.|[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}|[0-9][0-9 ()+.-]{8,}[0-9]' then raise exception using errcode='22023',message='no_contacts'; end if;
 select m.id into mid from public.plan_messages m where m.sender_id=actor and m.client_nonce=p_nonce and m.plan_id=p_id;
 if found then return mid; end if;
 if exists(select 1 from public.plan_messages m where m.sender_id=actor and m.client_nonce=p_nonce) then raise exception using errcode='22023',message='invalid_message'; end if;
 if (select count(*) from public.plan_messages m where m.sender_id=actor and m.created_at>now()-interval '1 minute')>=12
 or (select count(*) from public.plan_messages m where m.sender_id=actor and m.created_at>now()-interval '24 hours')>=300 then raise exception using errcode='P0001',message='chat_rate_limit'; end if;
 select * into p from public.plans where id=p_id;
 insert into public.plan_messages(plan_id,sender_id,client_nonce,body) values(p_id,actor,p_nonce,btrim(p_body)) returning id into mid;
 for target in select p.host_id union select r.guest_id from public.plan_requests r where r.plan_id=p_id and r.state='accepted' loop
  if target<>actor and noxu_private.chat_mode(p_id,target)='open' then
   perform noxu_private.notify_user(target,p_id,'chat','chat:'||p_id);
  end if;
 end loop;
 return mid;
end $$;

-- Mark only notifications for messages actually visible to this member, without
-- acknowledging a newer message which may have arrived since the snapshot.
create or replace function public.noxu_chat_ack(p_id uuid,p_message uuid) returns void
language plpgsql security definer set search_path='' as $$
declare seen_at timestamptz;
begin
 if not noxu_private.can_read_message(p_message,auth.uid()) then raise exception using errcode='42501',message='chat_unavailable'; end if;
 select m.created_at into seen_at from public.plan_messages m where m.id=p_message and m.plan_id=p_id;
 if not found then raise exception using errcode='42501',message='chat_unavailable'; end if;
 update public.noxu_notifications set read_at=now()
 where recipient=auth.uid() and plan_id=p_id and kind='chat' and read_at is null and created_at<=seen_at;
end $$;

-- Reporting preserves the chosen message precisely (not the entire conversation).
-- After departure the existing plan-level reporting controls remain available.
create or replace function public.noxu_chat_report(p_id uuid,p_message uuid,p_category text,p_details text,p_block boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); m public.plan_messages%rowtype; host uuid; member uuid; rid uuid; author text; inserted integer;
begin
 perform noxu_private.lock_beta();
 if p_block is null or not noxu_private.can_read_message(p_message,actor) then raise exception using errcode='42501',message='chat_unavailable'; end if;
 select * into m from public.plan_messages where id=p_message and plan_id=p_id;
 if not found or m.sender_id is null or m.sender_id=actor then raise exception using errcode='22023',message='invalid_report'; end if;
 select host_id into host from public.plans where id=p_id;
 if m.sender_id<>host then
  select r.id into member from public.plan_requests r where r.plan_id=p_id and r.guest_id=m.sender_id;
  if not found then raise exception using errcode='22023',message='invalid_report'; end if;
 end if;
 perform public.noxu_safety_action(p_id,member,case when p_block then 'report_block' else 'report' end,p_category,p_details);
 select r.id into rid from public.safety_reports r where r.plan_id=p_id and r.reporter=actor and r.subject=m.sender_id and r.category=p_category;
 if rid is null then raise exception using errcode='P0001',message='invalid_report'; end if;
 select display_name into author from public.profiles where id=m.sender_id;
 if (select count(*) from public.noxu_message_evidence e where e.report_id=rid)>=20 and not exists(select 1 from public.noxu_message_evidence e where e.report_id=rid and e.message_id=m.id) then raise exception using errcode='P0001',message='report_limit'; end if;
 insert into public.noxu_message_evidence(report_id,message_id,author_name,body,message_at)
 values(rid,m.id,coalesce(author,'Former member'),m.body,m.created_at) on conflict(report_id,message_id) do nothing;
 get diagnostics inserted=row_count;
 if inserted>0 then
  update public.safety_reports set state='open',reviewed_at=null,reviewed_by=null,review_note=null where id=rid and state='closed';
 end if;
 return rid;
end $$;
-- Explicit opt-in from plan Safety Mode: even after leaving/expiry, attach up
-- to ten previously visible messages from the reported member only, if still
-- retained. Never restore ordinary chat access or disclose other members' text.
create or replace function public.noxu_plan_report_with_messages(p_plan_id uuid,p_member_id uuid,p_category text,p_details text,p_block boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target uuid; host uuid; rid uuid; slots integer; inserted integer;
begin
 perform noxu_private.lock_beta();
 if p_block is null then raise exception using errcode='22023',message='invalid_report'; end if;
 perform public.noxu_safety_action(p_plan_id,p_member_id,case when p_block then 'report_block' else 'report' end,p_category,p_details);
 select p.host_id into host from public.plans p where p.id=p_plan_id;
 if p_member_id is null then target:=host;
 else select r.guest_id into target from public.plan_requests r where r.id=p_member_id and r.plan_id=p_plan_id; end if;
 select r.id into rid from public.safety_reports r where r.plan_id=p_plan_id and r.reporter=actor and r.subject=target and r.category=p_category;
 if rid is null then raise exception using errcode='P0001',message='invalid_report'; end if;
 select least(10,greatest(0,20-count(*)::int)) into slots from public.noxu_message_evidence e where e.report_id=rid;
 insert into public.noxu_message_evidence(report_id,message_id,author_name,body,message_at)
 select rid,m.id,coalesce(pr.display_name,'Former member'),m.body,m.created_at
 from public.plan_messages m left join public.profiles pr on pr.id=m.sender_id
 where m.plan_id=p_plan_id and m.sender_id=target and m.created_at>=now()-interval '30 days'
 and (host=actor or exists(select 1 from public.plan_requests me where me.plan_id=p_plan_id and me.guest_id=actor
  and me.approved_at<=m.created_at and (me.state='accepted' or me.decided_at>=m.created_at)))
 and not exists(select 1 from public.noxu_message_evidence e where e.report_id=rid and e.message_id=m.id)
 order by m.created_at desc,m.id desc limit slots
 on conflict(report_id,message_id) do nothing;
 get diagnostics inserted=row_count;
 if inserted>0 then
  update public.safety_reports set state='open',reviewed_at=null,reviewed_by=null,review_note=null where id=rid and state='closed';
 end if;
 return rid;
end $$;
create or replace function public.noxu_staff_evidence(p_report uuid)
returns table(id uuid,author_name text,body text,message_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 perform noxu_private.require_admin();
 return query select e.id,e.author_name,e.body,e.message_at from public.noxu_message_evidence e join public.safety_reports r on r.id=e.report_id
 where e.report_id=p_report and (r.state<>'closed' or r.reviewed_at>now()-interval '90 days')
 order by e.message_at limit 20;
end $$;

-- Minimal inbox: no message body, reporter or blocker identity, no contact info.
create or replace function public.noxu_inbox(p_offset integer)
returns table(id uuid,kind text,plan_id uuid,plan_title text,created_at timestamptz,read_at timestamptz,chat_available boolean)
language sql stable security definer set search_path='' as $$
 select n.id,n.kind,n.plan_id,p.title,n.created_at,n.read_at,
 coalesce(noxu_private.chat_mode(n.plan_id,auth.uid()) in ('open','read_only','waiting'),false)
 from public.noxu_notifications n left join public.plans p on p.id=n.plan_id
 where n.recipient=auth.uid() and n.created_at>now()-interval '30 days'
 and (n.kind<>'safety_report' or noxu_private.admin(auth.uid()))
 order by n.created_at desc,n.id limit 31 offset greatest(0,least(coalesce(p_offset,0),12000))
$$;
create or replace function public.noxu_inbox_count() returns integer language sql stable security definer set search_path='' as $$
 select count(*)::int from public.noxu_notifications n where n.recipient=auth.uid() and n.read_at is null and n.created_at>now()-interval '30 days'
 and (n.kind<>'safety_report' or noxu_private.admin(auth.uid()))
$$;
create or replace function public.noxu_inbox_read(p_id uuid,p_all boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_all is null or (not p_all and p_id is null) then raise exception using errcode='42501',message='profile_required'; end if;
 update public.noxu_notifications set read_at=now() where recipient=auth.uid() and read_at is null and (p_all or id=p_id);
end $$;

-- Owner-only database maintenance. Schedule once per day with Supabase Cron, or execute
-- in SQL Editor during private development. Reads already enforce expiry even without it.
create or replace function noxu_private.prune_day7() returns void
language plpgsql security definer set search_path='' as $$
begin
 delete from public.plan_messages where created_at<now()-interval '30 days';
 delete from public.noxu_notifications where created_at<now()-interval '30 days';
 delete from public.noxu_message_evidence e using public.safety_reports r
 where e.report_id=r.id and r.state='closed' and r.reviewed_at<now()-interval '90 days';
end $$;

revoke all on all functions in schema noxu_private from public,anon,authenticated;
do $$
declare fn regprocedure;
begin
 for fn in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in (
 'noxu_chat_rooms','noxu_chat_snapshot','noxu_chat_send','noxu_chat_ack','noxu_chat_report','noxu_plan_report_with_messages','noxu_staff_evidence','noxu_inbox','noxu_inbox_count','noxu_inbox_read','noxu_staff_access','noxu_staff_members'
 ) loop
  execute format('revoke all on function %s from public,anon,authenticated',fn);
  execute format('grant execute on function %s to authenticated',fn);
 end loop;
end $$;
create or replace function public.noxu_day7_health() returns text language sql stable security invoker set search_path='' as $$ select 'noxu-day7-ok'::text; $$;
revoke all on function public.noxu_day7_health() from public,anon,authenticated;
grant execute on function public.noxu_day7_health() to anon,authenticated;
notify pgrst,'reload schema';
commit;
