-- Day 10: private realtime refresh hints and ephemeral group typing.
-- Apply AFTER Day 9, as the database owner, in Supabase SQL Editor.
-- No application table is added to the realtime publication.
begin;
do $$
begin
 if to_regprocedure('public.noxu_day9_health()') is null then raise exception 'Apply Day 9 first';end if;
 if to_regclass('realtime.messages') is null or to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null or to_regprocedure('realtime.topic()') is null then
  raise exception 'Supabase Realtime Broadcast is unavailable. Enable/update Realtime before applying Day 10.';
 end if;
 -- Supabase owns this table; postgres may create policies but cannot ALTER it.
 if not exists(select 1 from pg_catalog.pg_class where oid=to_regclass('realtime.messages') and relrowsecurity) then
  raise exception 'Realtime RLS must already be enabled by Supabase. Contact project support.';
 end if;
end $$;
-- Scope restrictive policies to Noxu topics, so an existing permissive policy cannot
-- accidentally authorize another user's topic or client-originated refresh signals.
drop policy if exists noxu_rt_receive on realtime.messages;
create policy noxu_rt_receive on realtime.messages for select to authenticated using(
 extension='broadcast' and (select realtime.topic())='noxu:user:'||(select auth.uid())::text
 and topic=(select realtime.topic()) and (select public.noxu_confirmed_session())
);
drop policy if exists noxu_rt_scope_read on realtime.messages;
create policy noxu_rt_scope_read on realtime.messages as restrictive for select to authenticated using(
 (coalesce((select realtime.topic()),'') not like 'noxu:user:%' and coalesce(topic,'') not like 'noxu:user:%')
 or (extension='broadcast' and (select realtime.topic())='noxu:user:'||(select auth.uid())::text
 and topic=(select realtime.topic()) and (select public.noxu_confirmed_session()))
);
drop policy if exists noxu_rt_anon_read on realtime.messages;
create policy noxu_rt_anon_read on realtime.messages as restrictive for select to anon using(
 coalesce((select realtime.topic()),'') not like 'noxu:user:%' and coalesce(topic,'') not like 'noxu:user:%'
);
drop policy if exists noxu_rt_scope_send on realtime.messages;
create policy noxu_rt_scope_send on realtime.messages as restrictive for insert to anon,authenticated with check(
 coalesce((select realtime.topic()),'') not like 'noxu:user:%' and coalesce(topic,'') not like 'noxu:user:%'
);
drop policy if exists noxu_rt_scope_update on realtime.messages;
create policy noxu_rt_scope_update on realtime.messages as restrictive for update to anon,authenticated using(
 coalesce((select realtime.topic()),'') not like 'noxu:user:%' and coalesce(topic,'') not like 'noxu:user:%'
) with check (coalesce((select realtime.topic()),'') not like 'noxu:user:%' and coalesce(topic,'') not like 'noxu:user:%');
drop policy if exists noxu_rt_scope_delete on realtime.messages;
create policy noxu_rt_scope_delete on realtime.messages as restrictive for delete to anon,authenticated using(
 coalesce((select realtime.topic()),'') not like 'noxu:user:%' and coalesce(topic,'') not like 'noxu:user:%'
);

create table if not exists public.noxu_chat_typing(
 actor_id uuid primary key references public.profiles(id) on delete cascade,
 plan_id uuid not null references public.plans(id) on delete cascade,
 last_signal_at timestamptz not null,
 expires_at timestamptz not null
);
create index if not exists noxu_typing_plan on public.noxu_chat_typing(plan_id,expires_at);
alter table public.noxu_chat_typing enable row level security;
revoke all on public.noxu_chat_typing from public,anon,authenticated;

-- A signal is NOT application data. It contains one fixed scope only.
-- In case Realtime is unavailable, preserve the committed message or action.
-- Clients have HTTP fallback and still receive data only via authorized RPCs.
create or replace function noxu_private.signal_user(p_user uuid,p_scope text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_user is null or p_scope is null or p_scope not in ('inbox','conversation','typing','membership') then return;end if;
 perform realtime.send(jsonb_build_object('scope',p_scope),'noxu_refresh','noxu:user:'||p_user::text,true);
exception when others then
 raise warning 'Noxu realtime hint unavailable (%)',sqlstate;
end $$;
create or replace function noxu_private.signal_group(p_plan uuid,p_scope text,p_skip uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 for target in select p.host_id from public.plans p where p.id=p_plan
 union select r.guest_id from public.plan_requests r where r.plan_id=p_plan and r.state='accepted' loop
  if target is distinct from p_skip and (p_scope<>'typing' or noxu_private.chat_mode(p_plan,target)='open') then
   perform noxu_private.signal_user(target,p_scope);
  end if;
 end loop;
end $$;
create or replace function noxu_private.realtime_notification() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if new.read_at is not distinct from old.read_at and new.created_at is not distinct from old.created_at then return new;end if;
 end if;
 if new.kind in ('safety_report','appeal_new') and not noxu_private.admin(new.recipient) then return new;end if;
 if new.kind='chat' and noxu_private.chat_mode(new.plan_id,new.recipient) is null then return new;end if;
 perform noxu_private.signal_user(new.recipient,case when new.kind='chat' then 'conversation' else 'inbox' end);
 return new;
end $$;
drop trigger if exists noxu_rt_notification on public.noxu_notifications;
create trigger noxu_rt_notification after insert or update of read_at,created_at on public.noxu_notifications for each row execute function noxu_private.realtime_notification();

create or replace function noxu_private.realtime_message() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.noxu_chat_typing set expires_at=now() where actor_id=new.sender_id and plan_id=new.plan_id and expires_at>now();
 -- The Day 7 send RPC already updates recipient notifications; also refresh sender's other tabs.
 perform noxu_private.signal_user(new.sender_id,'conversation');
 return new;
end $$;
drop trigger if exists noxu_rt_message on public.plan_messages;
create trigger noxu_rt_message after insert on public.plan_messages for each row execute function noxu_private.realtime_message();

create or replace function noxu_private.realtime_membership() returns trigger language plpgsql security definer set search_path='' as $$
declare pid uuid; guest uuid; relevant boolean;
begin
 if tg_op='DELETE' then pid:=old.plan_id;guest:=old.guest_id;relevant:=old.state='accepted';
 elsif tg_op='INSERT' then pid:=new.plan_id;guest:=new.guest_id;relevant:=new.state='accepted';
 else pid:=new.plan_id;guest:=new.guest_id;relevant:=old.state is distinct from new.state and (old.state='accepted' or new.state='accepted');end if;
 if relevant then
  perform noxu_private.signal_group(pid,'membership',guest);
  perform noxu_private.signal_user(guest,'membership');
  if tg_op='DELETE' then delete from public.noxu_chat_typing where actor_id=guest and plan_id=pid;
  elsif new.state<>'accepted' then delete from public.noxu_chat_typing where actor_id=guest and plan_id=pid;end if;
 end if;
 return null;
end $$;
drop trigger if exists noxu_rt_membership on public.plan_requests;
create trigger noxu_rt_membership after insert or update of state or delete on public.plan_requests for each row execute function noxu_private.realtime_membership();

create or replace function noxu_private.realtime_plan() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status is distinct from old.status or new.starts_at is distinct from old.starts_at
 or new.duration_minutes is distinct from old.duration_minutes or new.capacity is distinct from old.capacity
 or new.host_id is distinct from old.host_id or new.title is distinct from old.title then
  perform noxu_private.signal_group(new.id,'membership');
  if old.host_id is distinct from new.host_id then perform noxu_private.signal_user(old.host_id,'membership');end if;
 end if;
 return new;
end $$;
drop trigger if exists noxu_rt_plan on public.plans;
create trigger noxu_rt_plan after update of status,starts_at,duration_minutes,capacity,host_id,title on public.plans for each row execute function noxu_private.realtime_plan();

create or replace function noxu_private.realtime_block() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
  perform noxu_private.signal_user(old.blocker,'membership');perform noxu_private.signal_user(old.blocked,'membership');
 else
  perform noxu_private.signal_user(new.blocker,'membership');perform noxu_private.signal_user(new.blocked,'membership');
 end if;
 return null;
end $$;
drop trigger if exists noxu_rt_block on public.member_blocks;
create trigger noxu_rt_block after insert or delete on public.member_blocks for each row execute function noxu_private.realtime_block();

create or replace function noxu_private.realtime_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then if new.state is not distinct from old.state then return new;end if;end if;
 perform noxu_private.signal_user(new.user_id,'membership');
 return new;
end $$;
drop trigger if exists noxu_rt_access on public.beta_access;
create trigger noxu_rt_access after insert or update of state on public.beta_access for each row execute function noxu_private.realtime_access();

-- Typing: no text, just one expiring row per actor; server validates membership.
-- Stop is idempotent. Throttle per actor across all plans and tabs.
create or replace function public.noxu_chat_typing(p_id uuid,p_active boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); previous public.noxu_chat_typing%rowtype; t timestamptz:=clock_timestamp();
begin
 if actor is null or p_active is null or p_id is null or not public.noxu_confirmed_session() then return false;end if;
 perform noxu_private.lock_beta();
 select * into previous from public.noxu_chat_typing where actor_id=actor;
 if not p_active then
  if previous.plan_id=p_id and previous.expires_at>t then
   update public.noxu_chat_typing set expires_at=t where actor_id=actor;
   if noxu_private.chat_mode(p_id,actor)='open' then perform noxu_private.signal_group(p_id,'typing',actor);end if;
  end if;
  return true;
 end if;
 if noxu_private.chat_mode(p_id,actor) is distinct from 'open' then return false;end if;
 if previous.last_signal_at>t-interval '2500 milliseconds' then return false;end if;
 insert into public.noxu_chat_typing(actor_id,plan_id,last_signal_at,expires_at) values(actor,p_id,t,t+interval '6 seconds')
 on conflict(actor_id) do update set plan_id=excluded.plan_id,last_signal_at=excluded.last_signal_at,expires_at=excluded.expires_at;
 if previous.plan_id is distinct from p_id and previous.expires_at>t and noxu_private.chat_mode(previous.plan_id,actor)='open' then
  perform noxu_private.signal_group(previous.plan_id,'typing',actor);
 end if;
 perform noxu_private.signal_group(p_id,'typing',actor);
 return true;
end $$;

create or replace function public.noxu_chat_snapshot(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); mode text; result jsonb; p public.plans%rowtype; typing_ms integer:=0;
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
 if mode='open' then
  select coalesce(greatest(0,least(6000,coalesce(ceil(extract(epoch from (max(t.expires_at)-now()))*1000)::int,0))),0) into typing_ms
  from public.noxu_chat_typing t where t.plan_id=p_id and t.actor_id<>actor and t.expires_at>now()
  and noxu_private.chat_mode(p_id,t.actor_id)='open' and not noxu_private.blocked(actor,t.actor_id);

 end if;
 return jsonb_build_object('typing_for_ms',typing_ms,'plan_id',p.id,'title',p.title,'starts_at',p.starts_at,'mode',mode,'confirmed',noxu_private.headcount(p_id),'capacity',p.capacity,'messages',result);
end $$;

-- One unread indicator per open/readable group, not a per-message receipt.
create or replace function public.noxu_chat_unread() returns table(plan_id uuid)
language sql stable security definer set search_path='' as $$
 select distinct n.plan_id from public.noxu_notifications n
 where n.recipient=auth.uid() and n.kind='chat' and n.read_at is null
 and n.created_at>now()-interval '30 days' and noxu_private.chat_mode(n.plan_id,auth.uid()) in ('open','read_only','waiting')
$$;
create or replace function noxu_private.prune_day10() returns void
language sql security definer set search_path='' as $$
 delete from public.noxu_chat_typing where last_signal_at<now()-interval '1 day';
$$;
revoke all on all functions in schema noxu_private from public,anon,authenticated;
revoke all on function public.noxu_chat_typing(uuid,boolean),public.noxu_chat_unread(),public.noxu_chat_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.noxu_chat_typing(uuid,boolean),public.noxu_chat_unread(),public.noxu_chat_snapshot(uuid) to authenticated;
create or replace function public.noxu_day10_health() returns text language sql stable security invoker set search_path='' as $$select 'noxu-day10-ok'::text$$;
revoke all on function public.noxu_day10_health() from public,anon,authenticated;
grant execute on function public.noxu_day10_health() to anon,authenticated;
notify pgrst,'reload schema';
commit;
