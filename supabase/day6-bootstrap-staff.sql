-- Run ONLY in the Supabase SQL Editor as the trusted database owner.
-- First create/sign in to your own Noxu account and complete its profile.
-- Copy your exact user UUID from Authentication > Users, replace the placeholder.
-- Do not publish this edited query with a real account identifier.
insert into public.beta_admins(user_id)
select id from public.profiles
where id = '00000000-0000-0000-0000-000000000000'::uuid
on conflict(user_id) do nothing;
-- Expect one inserted row (or already registered). No user is auto-approved.
-- In /admin > Members, manually approve the account after verifying the profile/photo.
