-- Noxu Day 3. Run on noxu-development, not the old MongoDB system.
-- Non-destructive, rerunnable for the schema created by this migration.
begin;
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 50),
  date_of_birth date not null check (date_of_birth >= date '1900-01-01' and date_of_birth <= (current_date - interval '18 years')::date),
  city text not null check (city in ('Chandigarh','Mohali','Panchkula','Kharar')),
  bio text not null default '' check (char_length(bio) <= 240),
  interests text[] not null check (cardinality(interests) between 1 and 6 and array_position(interests, null) is null and interests <@ array['Coffee & food','Movies','Badminton','Cricket','Board games','Gaming','Photography','Music','Fitness','Walks & outdoors','Art & culture','Weekend outings']::text[]),
  availability text[] not null default '{}' check (cardinality(availability) <= 5 and array_position(availability, null) is null and availability <@ array['Weekday mornings','Weekday evenings','Weekend mornings','Weekend evenings','Flexible']::text[]),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.waitlist (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now()
);
create or replace function public.noxu_profile_touch() returns trigger language plpgsql security invoker set search_path = '' as $$
begin new.updated_at := now(); new.created_at := old.created_at; return new; end; $$;
revoke all on function public.noxu_profile_touch() from public;
drop trigger if exists noxu_profiles_touch on public.profiles;
create trigger noxu_profiles_touch before update on public.profiles for each row execute function public.noxu_profile_touch();
alter table public.profiles enable row level security;
alter table public.waitlist enable row level security;
revoke all on public.profiles, public.waitlist from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id,display_name,date_of_birth,city,bio,interests,availability), update (display_name,date_of_birth,city,bio,interests,availability) on public.profiles to authenticated;
-- PostgREST upsert sets id in ON CONFLICT, so allow updating id; RLS requires it remain the user's own ID.
grant update (id) on public.profiles to authenticated;
grant select, delete on public.waitlist to authenticated;
grant insert (user_id) on public.waitlist to authenticated;
drop policy if exists noxu_profile_read on public.profiles;
create policy noxu_profile_read on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists noxu_profile_insert on public.profiles;
create policy noxu_profile_insert on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists noxu_profile_update on public.profiles;
create policy noxu_profile_update on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists noxu_waitlist_read on public.waitlist;
create policy noxu_waitlist_read on public.waitlist for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists noxu_waitlist_insert on public.waitlist;
create policy noxu_waitlist_insert on public.waitlist for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists noxu_waitlist_delete on public.waitlist;
create policy noxu_waitlist_delete on public.waitlist for delete to authenticated using ((select auth.uid()) = user_id);
-- Private, owner-only image storage. No public listing or cross-user reads.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('noxu-avatars','noxu-avatars',false,2097152,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists noxu_avatar_read on storage.objects;
create policy noxu_avatar_read on storage.objects for select to authenticated using (bucket_id='noxu-avatars' and name=(select auth.uid())::text||'/avatar');
drop policy if exists noxu_avatar_insert on storage.objects;
create policy noxu_avatar_insert on storage.objects for insert to authenticated with check (bucket_id='noxu-avatars' and name=(select auth.uid())::text||'/avatar');
drop policy if exists noxu_avatar_update on storage.objects;
create policy noxu_avatar_update on storage.objects for update to authenticated using (bucket_id='noxu-avatars' and name=(select auth.uid())::text||'/avatar') with check (bucket_id='noxu-avatars' and name=(select auth.uid())::text||'/avatar');
drop policy if exists noxu_avatar_delete on storage.objects;
create policy noxu_avatar_delete on storage.objects for delete to authenticated using (bucket_id='noxu-avatars' and name=(select auth.uid())::text||'/avatar');
-- Return only the migration marker, not user data.
create or replace function public.noxu_day3_health() returns text language sql stable security invoker set search_path='' as $$ select 'noxu-day3-ok'::text; $$;
revoke all on function public.noxu_day3_health() from public;
grant execute on function public.noxu_day3_health() to anon,authenticated;
commit;
