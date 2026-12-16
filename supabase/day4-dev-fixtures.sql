-- OPTIONAL: development project only. These are intentionally labeled test records.
-- Remove them using day4-remove-fixtures.sql before opening access to other users.
insert into public.plans(id,title,description,category,city,locality,starts_at,budget_min,budget_max,capacity,status) values
('d4000000-0000-4000-8000-000000000001','[TEST] Coffee after class','Development fixture only. No actual meetup is scheduled.','Coffee & food','Chandigarh','Sector 26',now()+interval '1 day',100,250,5,'published'),
('d4000000-0000-4000-8000-000000000002','[TEST] Badminton doubles','Development fixture only. No actual meetup is scheduled.','Badminton','Mohali','Sector 70',now()+interval '2 days',100,200,4,'published'),
('d4000000-0000-4000-8000-000000000003','[TEST] Board game evening','Development fixture only. No actual meetup is scheduled.','Board games','Kharar','Central Kharar',now()+interval '3 days',0,0,6,'published')
on conflict(id) do nothing;
