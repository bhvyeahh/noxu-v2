-- Removes only the specifically identified Day 4 development fixtures and their bookmarks.
delete from public.plans where id in ('d4000000-0000-4000-8000-000000000001','d4000000-0000-4000-8000-000000000002','d4000000-0000-4000-8000-000000000003') and title like '[TEST]%';
