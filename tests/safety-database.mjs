import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const ids=Array.from({length:7},(_,i)=>`a0000000-0000-4000-8000-00000000000${i+1}`);
const [host,guest,guest2,guest3,pending,staff,unpictured]=ids;
const q=async(s,a=[]) => (await db.query(s,a)).rows;
let checks=0;
const eq=(actual,expected)=>{assert.deepEqual(actual,expected);checks++};
async function denied(s,a=[]){await assert.rejects(()=>q(s,a));checks++}
async function as(id){await db.exec('reset role');await q("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated')}
const call=async(name,params=[])=>q(`select * from public.${name}(${params.map((_,i)=>'$'+(i+1)).join(',')})`,params);
const scalar=async(name,params=[])=>Object.values((await call(name,params))[0])[0];
async function rejected(name,params=[]){await assert.rejects(()=>call(name,params));checks++}
const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
let venue,plan,r1,r2,r3;
const payload={title:'Group coffee',description:'Coffee and conversation',category:'Coffee & food',city:'Chandigarh',locality:'Sector 26',starts_at:day+'T10:30:00.000Z',duration_minutes:60,budget_min:100,budget_max:200,capacity:3,venue:'malicious private address',consent_version:'beta-v1'};
const save=(extra={},id=null,revision=null,publish=true)=>scalar('noxu_host_save',[id,revision,JSON.stringify({...payload,venue_id:venue,...extra}),publish]);
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,email text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;`);
 for(const f of ['20261216_day3.sql','20261216_day4.sql','20261225_day5.sql'])await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 for(const [i,id] of ids.entries()){
  await q("insert into auth.users(id,email_confirmed_at,email) values($1,now(),$2)",[id,`test${i}@example.test`]);
  await q("insert into profiles(id,display_name,date_of_birth,city,interests) values($1,$2,'2000-01-01','Chandigarh',array['Coffee & food'])",[id,'Member '+i]);
  if(id!==unpictured)await q("insert into storage.objects(bucket_id,name) values('noxu-avatars',$1)",[id+'/avatar']);
 }
 await q("insert into plans(host_id,title,description,category,city,locality,starts_at,capacity,status) values($1,'Legacy','Legacy','Coffee & food','Chandigarh','Sector 26',now()+interval '1 day',2,'published')",[host]);
 const migration=readFileSync('supabase/migrations/20261225_day6.sql','utf8');await db.exec(migration);await db.exec(migration);
 eq((await q("select status from plans where title='Legacy'"))[0].status,'draft');
 await q('insert into beta_admins(user_id) values($1)',[staff]);
 await as(pending);eq((await call('noxu_beta_status'))[0].state,'pending');
 await rejected('noxu_staff_access',[pending,'approved']);await rejected('noxu_staff_members',['',0]);await rejected('noxu_host_save',[null,null,JSON.stringify(payload),true]);
 await denied('select * from public.beta_access');await denied('select * from public.plan_requests');await denied('select * from public.safety_reports');
 await as(staff);eq((await call('noxu_beta_status'))[0].is_admin,true);
 await rejected('noxu_staff_access',[unpictured,'approved']);
 await rejected('noxu_staff_add_venue',['Test cafe','Chandigarh','Sector 26','Test public venue',false]);
 venue=await scalar('noxu_staff_add_venue',['Test cafe','Chandigarh','Sector 26','Test public venue',true]);
 for(const id of [host,guest,guest2,guest3])await call('noxu_staff_access',[id,'approved']);
 await as(host);eq((await call('noxu_beta_status'))[0].state,'approved');eq((await call('noxu_venues')).length,1);
 await assert.rejects(()=>save({capacity:2}));checks++;
 await assert.rejects(()=>save({capacity:7}));checks++;
 await assert.rejects(()=>save({venue_id:null}));checks++;
 await assert.rejects(()=>save({consent_version:''}));checks++;
 await assert.rejects(()=>save({starts_at:day+'T20:00:00.000Z'}));checks++;
 await assert.rejects(()=>save({description:'contact me at someone@example.test'}));checks++;
 plan=await save();await db.exec('reset role');eq((await q('select host_consent_version from plans where id=$1',[plan]))[0].host_consent_version,'beta-v1');await as(host);eq((await call('noxu_host_get',[plan]))[0].venue,'Test cafe — Test public venue');
 eq((await call('noxu_plan_participation',[plan]))[0].venue_name,'Test cafe');
 await rejected('noxu_plan_join',[plan,'hello','beta-v1']);
 await as(pending);eq((await q('select id from plans where id=$1',[plan])).length,0);eq((await call('noxu_plan_participation',[plan])).length,0);await rejected('noxu_plan_join',[plan,'','beta-v1']);
 await as(guest);eq((await q('select id from plans where id=$1',[plan])).length,1);
 eq((await call('noxu_plan_participation',[plan]))[0].venue_address,'Test public venue');
 eq((await call('noxu_host_get',[plan])).length,0);await denied('select * from public.plan_venues');
 await rejected('noxu_plan_join',[plan,'','wrong']);r1=await scalar('noxu_plan_join',[plan,'I like coffee','beta-v1']);
 await rejected('noxu_plan_join',[plan,'','beta-v1']);await rejected('noxu_request_decide',[plan,r1,'accept']);
 eq((await call('noxu_meetup',[plan])).length,0);
 await as(guest2);r2=await scalar('noxu_plan_join',[plan,'','beta-v1']);
 await as(guest3);r3=await scalar('noxu_plan_join',[plan,'','beta-v1']);
 await as(host);eq((await call('noxu_host_requests',[plan])).length,3);
 await assert.rejects(()=>save({title:'Changed'},plan,1));checks++;
 await call('noxu_request_decide',[plan,r1,'accept']);eq((await call('noxu_meetup',[plan]))[0].ready,false);
 await call('noxu_request_decide',[plan,r2,'accept']);eq((await call('noxu_meetup',[plan]))[0].ready,true);
 await rejected('noxu_request_decide',[plan,r3,'accept']);await call('noxu_request_decide',[plan,r3,'reject']);
 await as(guest3);await rejected('noxu_plan_join',[plan,'','beta-v1']);eq((await call('noxu_meetup',[plan])).length,0);
 await as(guest);eq((await call('noxu_meetup',[plan]))[0].confirmed,3);eq((await call('noxu_meetup_members',[plan])).length,1);
 await rejected('noxu_check_in',[plan,'arrived']); // outside window
 await call('noxu_safety_action',[plan,r2,'report_block','harassment','Test safety report']);
 eq((await call('noxu_blocks')).length,1);eq((await call('noxu_my_reports')).length,1);
 eq((await call('noxu_my_requests',[0]))[0].state,'withdrawn');eq((await call('noxu_meetup',[plan])).length,0);
 eq((await call('noxu_plan_participation',[plan])).length,0);await denied('select * from public.safety_reports');
 await as(guest2);eq((await call('noxu_my_reports')).length,0);eq((await call('noxu_meetup',[plan]))[0].ready,false);
 await as(host);eq((await call('noxu_meetup',[plan]))[0].confirmed,2);
 await as(staff);const report=(await call('noxu_staff_reports',[0,false]))[0];eq(report.category,'harassment');
 await call('noxu_staff_review',[report.id,'reviewing','Review test conduct',true]);
 await as(guest2);eq((await call('noxu_beta_status'))[0].state,'restricted');eq((await call('noxu_my_requests',[0]))[0].state,'removed');
 await as(host);await call('noxu_host_cancel',[plan,1]);eq((await call('noxu_host_get',[plan]))[0].status,'cancelled');
 await as(staff);await call('noxu_staff_review',[report.id,'closed','Case reviewed',false]);eq((await call('noxu_staff_reports',[0,true])).length,1);
 // Exercise another meetup and the actual arrival / exit path. The test owner
 // moves time into the check-in window; production clients cannot update plans directly.
 await call('noxu_staff_access',[guest2,'approved']);
 await as(host);const plan2=await save({title:'Check-in pilot'});
 await as(guest2);const second=await scalar('noxu_plan_join',[plan2,'','beta-v1']);
 await as(guest3);const third=await scalar('noxu_plan_join',[plan2,'','beta-v1']);
 await as(host);await call('noxu_request_decide',[plan2,second,'accept']);await call('noxu_request_decide',[plan2,third,'accept']);
 await as(guest);eq((await call('noxu_my_request',[plan2])).length,0);
 await rejected('noxu_plan_join',[plan2,'','beta-v1']);
 await denied('update public.plans set starts_at=now() where id=$1',[plan2]);
 await db.exec('reset role');await q("update public.plans set starts_at=now()+interval '10 minutes' where id=$1",[plan2]);
 await as(guest3);await call('noxu_check_in',[plan2,'arrived']);eq((await call('noxu_meetup',[plan2]))[0].check_in,'arrived');
 await call('noxu_check_in',[plan2,'left']);eq((await call('noxu_meetup',[plan2]))[0].check_in,'left');
 await as(host);await call('noxu_check_in',[plan2,'arrived']);eq((await call('noxu_meetup',[plan2]))[0].check_in,'arrived');
 await as(guest2);eq((await call('noxu_my_request',[plan2]))[0].state,'accepted');
 await as(staff);await call('noxu_staff_close_venue',[venue]);await as(host);eq((await call('noxu_venues')).length,0);
 eq((await call('noxu_host_get',[plan2]))[0].status,'cancelled');
 await as(guest3);eq((await call('noxu_my_request',[plan2]))[0].state,'cancelled');await rejected('noxu_check_in',[plan2,'arrived']);
 await denied('select * from public.safety_audit');
 await db.exec('reset role;set role anon');await rejected('noxu_staff_members',['',0]);await rejected('noxu_venues');eq(await scalar('noxu_day6_health'),'noxu-day6-ok');
 console.log(`Day 6 database: ${checks} assertions passed.`);
} finally{await db.close()}
