-- OPTIONAL test in the SQL Editor AFTER two real test accounts finish onboarding.
-- Uses a rollback transaction; no permanent changes. Run on development only.
begin;
select set_config('noxu.test_a',coalesce((select id::text from public.profiles order by id limit 1),''),true);
select set_config('noxu.test_b',coalesce((select id::text from public.profiles order by id offset 1 limit 1),''),true);
do $$ begin
  if current_setting('noxu.test_a')='' or current_setting('noxu.test_b')='' then raise exception 'Create two test profiles before running this test'; end if;
end $$;
select set_config('request.jwt.claim.sub',current_setting('noxu.test_a'),true);
select set_config('request.jwt.claims',json_build_object('sub',current_setting('noxu.test_a'),'role','authenticated','email','test@example.com','is_anonymous',false)::text,true);
set local role authenticated;
do $$
declare affected integer; other_id uuid := current_setting('noxu.test_b')::uuid;
begin
  if (select count(*) from public.profiles) <> 1 then raise exception 'Profile read isolation failed'; end if;
  if exists(select 1 from public.profiles where id=other_id) then raise exception 'Cross-user profile read allowed'; end if;
  update public.profiles set bio='temporary policy test' where id=other_id;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Cross-user profile update allowed'; end if;
  if exists(select 1 from public.waitlist where user_id=other_id) then raise exception 'Cross-user waitlist read allowed'; end if;
  begin
    insert into public.waitlist(user_id) values(other_id);
    raise exception 'Cross-user waitlist insert allowed';
  exception when insufficient_privilege then null;
  end;
  if exists(select 1 from storage.objects where bucket_id='noxu-avatars' and name=other_id::text||'/avatar') then raise exception 'Cross-user avatar read allowed'; end if;
  raise notice 'Day 3 owner isolation checks passed';
end $$;
reset role;
rollback;
