import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const ids=Array.from({length:7},(_,i)=>`a0000000-0000-4000-8000-00000000000${i+1}`);
const [host,guest,guest2,guest3,outsider,staff,unpictured]=ids;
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
const payload={title:'Group coffee',description:'Coffee and conversation',category:'Coffee & food',city:'Chandigarh',locality:'Sector 26',starts_at:day+'T10:30:00.000Z',duration_minutes:60,budget_min:100,budget_max:200,capacity:4,venue:'malicious private address',consent_version:'beta-v1'};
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
 const migration6=readFileSync('supabase/migrations/20261225_day6.sql','utf8');
 const migration7=readFileSync('supabase/migrations/20261225_day7.sql','utf8');
 await db.exec(migration6);
 await q('insert into beta_admins(user_id) values($1)',[staff]);
 await q("insert into beta_access(user_id,state) values($1,'restricted')",[outsider]);
 await db.exec(migration7);await db.exec(migration7);
 const nonce=i=>`b0000000-0000-4000-8000-${String(i).padStart(12,'0')}`;
 const snap=()=>scalar('noxu_chat_snapshot',[plan]);
 const send=(body,n)=>scalar('noxu_chat_send',[plan,body,nonce(n)]);
 const notices=()=>call('noxu_inbox',[0]);
 await as(host);eq((await call('noxu_beta_status'))[0].state,'approved');
 await as(unpictured);eq((await call('noxu_beta_status'))[0].state,'pending');await rejected('noxu_chat_send',[nonce(0),'Hello',nonce(1)]);
 await as(outsider);eq((await call('noxu_beta_status'))[0].state,'restricted');await rejected('noxu_staff_access',[outsider,'approved']);
 await as(staff);eq((await call('noxu_staff_members',['Member 0',0]))[0].state,'approved');
 venue=await scalar('noxu_staff_add_venue',['Test cafe','Chandigarh','Sector 26','Test public venue',true]);
 await call('noxu_staff_access',[outsider,'approved']);await as(outsider);eq((await call('noxu_beta_status'))[0].state,'approved');
 // No approval record at all is necessary for host or guests.
 await db.exec('reset role');eq((await q('select count(*)::int n from beta_access'))[0].n,1);
 // Exercise the former 50-member ceiling with a large cohort of complete automatic profiles.
 for(let i=1;i<=51;i++){
  const id=`c0000000-0000-4000-8000-${String(i).padStart(12,'0')}`;
  await q("insert into auth.users(id,email_confirmed_at,email) values($1,now(),$2)",[id,`large${i}@example.test`]);
  await q("insert into profiles(id,display_name,date_of_birth,city,interests) values($1,'Beta member','2000-01-01','Chandigarh',array['Coffee & food'])",[id]);
  await q("insert into storage.objects(bucket_id,name) values('noxu-avatars',$1)",[id+'/avatar']);
 }
 await as('c0000000-0000-4000-8000-000000000051');eq((await call('noxu_beta_status'))[0].state,'approved');
 await as(host);plan=await save();eq((await snap()).mode,'waiting');await rejected('noxu_chat_send',[plan,'Too early',nonce(1)]);
 await as(guest);eq((await q('select id from plans where id=$1',[plan])).length,1);
 r1=await scalar('noxu_plan_join',[plan,'','beta-v1']);await rejected('noxu_chat_snapshot',[plan]);
 await denied('select * from public.plan_messages');await denied('select * from public.noxu_notifications');await denied('select * from public.noxu_message_evidence');
 await denied('insert into public.plan_messages(plan_id,sender_id,client_nonce,body) values($1,$2,$3,$4)',[plan,host,nonce(1),'spoof']);
 await as(host);eq((await notices())[0].kind,'request_new');eq(await scalar('noxu_inbox_count'),1);
 const hostNotice=(await notices())[0].id;
 await as(guest2);r2=await scalar('noxu_plan_join',[plan,'','beta-v1']);
 await as(guest3);r3=await scalar('noxu_plan_join',[plan,'','beta-v1']);
 await as(outsider);await rejected('noxu_chat_snapshot',[plan]);eq((await notices()).length,0);await call('noxu_inbox_read',[hostNotice,false]);eq((await notices()).length,0);
 await as(host);eq(await scalar('noxu_inbox_count'),3);await call('noxu_inbox_read',[hostNotice,false]);eq(await scalar('noxu_inbox_count'),2);
 await call('noxu_request_decide',[plan,r1,'accept']);eq((await snap()).mode,'waiting');
 await as(guest);eq((await snap()).mode,'waiting');await rejected('noxu_chat_send',[plan,'Pair chat',nonce(2)]);eq((await notices())[0].kind,'request_accepted');
 await as(host);await call('noxu_request_decide',[plan,r2,'accept']);eq((await snap()).mode,'open');
 const m1=await send('Welcome to the coffee group',1);eq(await send('Welcome to the coffee group',1),m1);
 eq((await snap()).messages.length,1);eq((await snap()).messages[0].own,true);
 await rejected('noxu_chat_send',[plan,'https://example.test',nonce(3)]);
 await rejected('noxu_chat_send',[plan,'person@example.test',nonce(4)]);
 await rejected('noxu_chat_send',[plan,'',nonce(5)]);
 await rejected('noxu_chat_send',[plan,'x'.repeat(601),nonce(6)]);
 await as(guest);eq((await snap()).messages[0].own,false);eq((await snap()).messages[0].body,'Welcome to the coffee group');
 const m2=await send('I will arrive five minutes early.',7);
 await as(guest3);await rejected('noxu_chat_snapshot',[plan]);await rejected('noxu_chat_report',[plan,m2,'harassment','Not a participant',false]);
 await as(host);await call('noxu_request_decide',[plan,r3,'accept']);
 await as(guest3);eq((await snap()).messages.length,0);await rejected('noxu_chat_ack',[plan,m1]);eq((await call('noxu_chat_rooms')).length,1);
 await as(guest2);const m3=await send('I will be there too.',8);
 await as(guest3);eq((await snap()).messages.length,1);eq((await snap()).messages[0].id,m3);
 await rejected('noxu_chat_report',[plan,m1,'harassment','Earlier private message',false]);
 await as(guest);const inbox=(await notices()).filter(n=>n.kind==='chat');eq(inbox.length,1);eq(inbox[0].chat_available,true);eq((await notices()).some(n=>n.kind==='group_ready'),true);await call('noxu_chat_ack',[plan,m3]);eq((await notices()).filter(n=>n.kind==='chat')[0].read_at!==null,true);
 await call('noxu_inbox_read',[null,true]);eq(await scalar('noxu_inbox_count'),0);
 await rejected('noxu_staff_evidence',[nonce(99)]);await rejected('noxu_chat_report',[plan,m2,'harassment','Self reporting not allowed',false]);
 const rep=await scalar('noxu_chat_report',[plan,m3,'harassment','Test report of actual group message',true]);
 eq((await call('noxu_my_reports')).length,1);eq((await call('noxu_blocks')).length,1);
 await rejected('noxu_chat_snapshot',[plan]);await rejected('noxu_chat_send',[plan,'No access',nonce(9)]);
 const historical=await scalar('noxu_plan_report_with_messages',[plan,r2,'other','Historical report after leaving',false]);
 await as(outsider);await rejected('noxu_plan_report_with_messages',[plan,r2,'harassment','Not a member',false]);
 await as(staff);eq((await call('noxu_staff_evidence',[historical]))[0].body,'I will be there too.');await call('noxu_staff_review',[historical,'closed','Reviewed historical report',false]);
 await as(staff);eq((await notices()).some(n=>n.kind==='safety_report'),true);
 eq((await call('noxu_staff_evidence',[rep]))[0].body,'I will be there too.');
 await call('noxu_staff_review',[rep,'reviewing','Review actual evidence',false]);
 await as(guest);eq((await notices()).some(n=>n.kind==='report_update'),true);
 await as(guest2);eq((await call('noxu_my_reports')).length,0);await denied('select * from public.noxu_message_evidence');
 await as(host);eq((await snap()).mode,'open');
 // Slow mode is global per sender and enforced at database boundary.
 for(let i=10;i<=20;i++)await send('Planning the meetup.',i);
 await rejected('noxu_chat_send',[plan,'Too fast',nonce(21)]);
 // Shift simulated time (owner only) to exercise read-only and expiry.
 await db.exec('reset role');await q("update plans set starts_at=now()-interval '4 hours' where id=$1",[plan]);
 await as(host);eq((await snap()).mode,'read_only');await rejected('noxu_chat_send',[plan,'Chat closed',nonce(22)]);
 await db.exec('reset role');await q("update plans set starts_at=now()-interval '26 hours' where id=$1",[plan]);
 await as(host);await rejected('noxu_chat_snapshot',[plan]);eq((await call('noxu_chat_rooms')).length,0);
 await as(staff);await call('noxu_staff_review',[rep,'closed','Test conclusion',false]);
 await db.exec('reset role');await q("update plan_messages set created_at=now()-interval '31 days' where plan_id=$1",[plan]);
 await q("update safety_reports set reviewed_at=now()-interval '91 days' where id in ($1,$2)",[rep,historical]);
 await q("update noxu_notifications set created_at=now()-interval '31 days'");
 await q('select noxu_private.prune_day7()');
 eq((await q('select count(*)::int n from plan_messages'))[0].n,0);eq((await q('select count(*)::int n from noxu_message_evidence'))[0].n,0);
 eq((await q('select count(*)::int n from noxu_notifications'))[0].n,0);
 await as(host);await denied('select noxu_private.prune_day7()');
 await db.exec('reset role;set role anon');await rejected('noxu_chat_rooms');await rejected('noxu_inbox_count');eq(await scalar('noxu_day7_health'),'noxu-day7-ok');
 console.log(`Day 7 database: ${checks} assertions passed.`);
}finally{await db.close()}
