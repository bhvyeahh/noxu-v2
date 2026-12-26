import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const db=new PGlite();
const ids=Array.from({length:7},(_,i)=>`d8000000-0000-4000-8000-00000000000${i+1}`);
const [host,g1,g2,g3,outsider,staff,unpictured]=ids;
const q=async(s,a=[]) => (await db.query(s,a)).rows;
let checks=0;
const eq=(actual,expected)=>{assert.deepEqual(actual,expected);checks++};
async function as(id){await db.exec('reset role');await q("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated')}
const call=async(name,params=[])=>q(`select * from public.${name}(${params.map((_,i)=>'$'+(i+1)).join(',')})`,params);
const scalar=async(name,params=[])=>Object.values((await call(name,params))[0])[0];
async function rejected(name,params=[],message){await assert.rejects(()=>call(name,params),message?new RegExp(message):undefined);checks++}
async function denied(sql,args=[]){await assert.rejects(()=>q(sql,args));checks++}
const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
const venue={name:'Test public cafe',city:'Chandigarh',locality:'Sector 26',address:'Sector 26 Market, Chandigarh',kind:'Cafe or restaurant'};
const payload={title:'Group coffee',description:'Coffee and conversation',category:'Coffee & food',city:'Chandigarh',locality:'Sector 26',starts_at:day+'T10:30:00.000Z',duration_minutes:60,budget_min:100,budget_max:200,capacity:4,venue:venue.name,venue_consent:true,consent_version:'beta-v1',venue_input:venue};
const save=(extra={},id=null,revision=null,publish=true)=>scalar('noxu_host_save',[id,revision,JSON.stringify({...payload,...extra}),publish]);
const rejectSave=(extra,message)=>rejected('noxu_host_save',[null,null,JSON.stringify({...payload,...extra}),true],message);
const feedback=(id,stars=5,comfortable=true,boundaries=true,again=true)=>call('noxu_submit_feedback',[id,stars,comfortable,boundaries,again]);
async function attend(plan,guests){
 const reqs=[];
 for(const guest of guests){await as(guest);reqs.push(await scalar('noxu_plan_join',[plan,'','beta-v1']));}
 await as(host);for(const r of reqs)await call('noxu_request_decide',[plan,r,'accept']);
 await db.exec('reset role');await q("update plans set starts_at=now()-interval '10 minutes' where id=$1",[plan]);
 await as(host);await call('noxu_check_in',[plan,'arrived']);await call('noxu_check_in',[plan,'left']);
 for(const guest of guests){await as(guest);await call('noxu_check_in',[plan,'arrived']);await call('noxu_check_in',[plan,'left']);}
 await db.exec('reset role');eq((await q("select count(*)::int n from plan_requests where plan_id=$1 and arrived_at is not null and check_in='left'",[plan]))[0].n,guests.length);
 eq((await q("select count(*)::int n from host_checkins where plan_id=$1 and arrived_at is not null and state='left'",[plan]))[0].n,1);
 await as(guests[0]);eq(await scalar('noxu_feedback_state',[plan]),'unavailable');await rejected('noxu_submit_feedback',[plan,5,true,true,true],'feedback_unavailable');
 await db.exec('reset role');await q("update plans set starts_at=now()-interval '4 hours' where id=$1",[plan]);
}
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,email text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;`);
 for(const f of ['20261216_day3.sql','20261216_day4.sql','20261225_day5.sql','20261225_day6.sql','20261225_day7.sql'])await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 for(const [i,id] of ids.entries()){
  await q("insert into auth.users(id,email_confirmed_at,email) values($1,now(),$2)",[id,`trust${i}@example.test`]);
  await q("insert into profiles(id,display_name,date_of_birth,city,interests) values($1,$2,'2000-01-01','Chandigarh',array['Coffee & food'])",[id,'Member '+i]);
  if(id!==unpictured)await q("insert into storage.objects(bucket_id,name) values('noxu-avatars',$1)",[id+'/avatar']);
 }
 await q('insert into beta_admins(user_id) values($1)',[staff]);
 await as(staff);const oldVenue=await scalar('noxu_staff_add_venue',['Legacy public cafe','Chandigarh','Sector 17','Public market address',true]);
 await as(host);const oldPlan=await save({venue_id:oldVenue,venue_input:null,venue_consent:null});
 await db.exec('reset role');const migration=readFileSync('supabase/migrations/20261225_day8.sql','utf8');await db.exec(migration);await db.exec(migration);
 if(process.argv.includes('--day9'))await db.exec(readFileSync('supabase/migrations/20261226_day9.sql','utf8'));
 eq(await scalar('noxu_day8_health'),'noxu-day8-ok');
 await as(host);eq((await call('noxu_host_venue_details',[oldPlan]))[0].source,'legacy_reviewed');
 eq((await call('noxu_venue_search',['public','Chandigarh'])).length,1);
 await as(unpictured);await rejected('noxu_venue_search',['test','Chandigarh'],'beta_required');await denied('select * from approved_venues');
 await as(host);await rejectSave({venue_input:null},'venue_required');await rejectSave({venue_consent:false},'public_venue_consent');
 await rejectSave({venue_input:{...venue,address:'Flat 123, private residence'}},'invalid_venue');
 await rejectSave({venue_input:{...venue,kind:'Private home'}},'invalid_venue');
 await rejectSave({venue_input:{...venue,city:'Delhi'}},'invalid_venue');
 await rejectSave({venue_input:{...venue,address:'Contact https://example.test'}},'no_contacts');
 const draft=await save({venue_input:null,venue_consent:false,venue:''},null,null,false);
 eq((await call('noxu_host_get',[draft]))[0].status,'draft');
 const p1=await save({},draft,1);eq(p1,draft);
 const selected=(await call('noxu_host_venue_details',[p1]))[0];eq(selected.source,'host_added');eq(selected.active,true);
 eq((await call('noxu_venue_search',['TEST PUBLIC','Chandigarh']))[0].id,selected.id);
 const p2=await save({venue_input:{...venue,name:'TEST public cafe',address:'Sector 26 market Chandigarh'}});
 eq((await call('noxu_host_venue_details',[p2]))[0].id,selected.id);
 const future=await save({venue_id:selected.id,venue_input:null});
 await as(outsider);eq(await scalar('noxu_plan_venue_source',[future]),'host_added');eq((await call('noxu_host_venue_details',[future])).length,0);
 eq((await call('noxu_host_trust',[future]))[0].rating,null);eq((await call('noxu_host_trust',[future]))[0].reviewers,0);
 await rejected('noxu_submit_feedback',[future,5,true,true,true],'feedback_unavailable');await denied('select * from meetup_feedback');await denied('select * from access_appeals');await denied('select * from venue_search_quota');
 await as(host);await rejected('noxu_submit_feedback',[p1,5,true,true,true],'feedback_unavailable');
 // Group attendance is recorded only through the existing check-in RPC.
 await attend(p1,[g1,g2]);await as(g1);eq(await scalar('noxu_feedback_state',[p1]),'eligible');eq((await call('noxu_feedback_due'))[0].plan_id,p1);
 await rejected('noxu_submit_feedback',[p1,6,true,true,true],'invalid_feedback');
 await feedback(p1,4,false,false,false);eq(await scalar('noxu_feedback_state',[p1]),'submitted');eq((await call('noxu_feedback_due')).length,0);
 await rejected('noxu_submit_feedback',[p1,5,true,true,true],'feedback_submitted');
 await as(g2);await feedback(p1,5,false,true,false);
 await as(outsider);eq((await call('noxu_host_trust',[future]))[0].rating,null);
 await attend(p2,[g1,g3]);await as(g1);await feedback(p2,2);await as(g3);await feedback(p2,5);
 // Approved but not arrived cannot review; expired eligibility closes even for arrival.
 // Create a separate approved non-arrival fixture.
 await as(host);const notAttended=await save({venue_id:selected.id,venue_input:null});
 await as(g2);const req=await scalar('noxu_plan_join',[notAttended,'','beta-v1']);await as(host);await call('noxu_request_decide',[notAttended,req,'accept']);
 await db.exec('reset role');await q("update plans set starts_at=now()-interval '4 hours' where id=$1",[notAttended]);
 await as(g2);await rejected('noxu_submit_feedback',[notAttended,5,true,true,true],'feedback_unavailable');
 await db.exec('reset role');await q("update plans set starts_at=now()-interval '70 minutes' where id=$1",[notAttended]);await as(g2);await rejected('noxu_check_in',[notAttended,'arrived'],'checkin_unavailable');
 await db.exec('reset role');await q("update plans set starts_at=now()-interval '4 hours' where id=$1",[notAttended]);
 await as(outsider);const reputation=(await call('noxu_host_trust',[future]))[0];eq(Number(reputation.rating),4.3);eq(reputation.reviewers,3);eq(reputation.hosted_groups,2);
 eq((await call('noxu_host_trust',[p1])).length,0);await rejected('noxu_staff_feedback_signals',[0],'staff_required');
 await as(host);await denied('select * from meetup_feedback');eq((await call('noxu_host_trust',[future]))[0].reviewers,3);
 await as(staff);const signal=(await call('noxu_staff_feedback_signals',[0]))[0];eq(signal.concerned_guests,2);eq(signal.meetups,1);eq(Object.hasOwn(signal,'reviewer'),false);
 await rejected('noxu_staff_add_venue',['Unauthorized workflow','Chandigarh','Sector 26','Market place',true]);await rejected('noxu_staff_close_venue',[selected.id]);
 await as(outsider);await call('noxu_safety_action',[future,null,'report','unsafe_venue','Place appears unsuitable']);
 const rep=(await call('noxu_my_reports'))[0].id;await rejected('noxu_staff_disable_reported_venue',[rep,'Confirmed concern'],'staff_required');
 await as(staff);eq((await call('noxu_staff_reports',[0,false]))[0].reported_venue_name,venue.name);
 await call('noxu_staff_disable_reported_venue',[rep,'Confirmed concern']);
 await as(host);eq((await call('noxu_host_get',[future]))[0].status,'cancelled');eq((await call('noxu_venue_search',['test public','Chandigarh'])).length,0);
 await rejectSave({venue_id:selected.id,venue_input:null},'venue_unavailable');await rejectSave({venue_input:{...venue,address:'Different wording, Sector 26 Market'}},'venue_unavailable');
 // Quotas prevent unbounded third-party calls.
 for(let i=0;i<20;i++)eq(await scalar('noxu_venue_search_quota'),true);
 eq(await scalar('noxu_venue_search_quota'),false);
 for(let i=0;i<4;i++)await save({venue_input:{...venue,name:'Another venue '+i,address:'Public market entrance '+i}});
 await rejectSave({venue_input:{...venue,name:'Another venue 5',address:'Public market entrance 5'}},'venue_limit');
 // Appeals never restore access automatically; a different user cannot view or decide.
 await as(g3);await rejected('noxu_submit_appeal',['Please review my account'],'appeal_unavailable');
 await as(staff);await call('noxu_staff_access',[g3,'restricted']);
 await as(g3);eq((await call('noxu_my_appeal'))[0].can_submit,true);
 const appeal=await scalar('noxu_submit_appeal',['I believe this decision was mistaken.']);
 eq((await call('noxu_my_appeal'))[0].state,'pending');eq((await call('noxu_my_appeal'))[0].can_submit,false);eq((await call('noxu_beta_status'))[0].state,'restricted');
 await rejected('noxu_submit_appeal',['Try again to bypass'],'appeal_exists');
 await as(outsider);eq((await call('noxu_my_appeal')).length,0);eq((await call('noxu_inbox',[0])).some(n=>n.kind==='appeal_new'),false);await rejected('noxu_staff_appeals',[0],'staff_required');await rejected('noxu_staff_decide_appeal',[appeal,'restored','Not allowed'],'staff_required');
 await as(staff);eq((await call('noxu_staff_appeals',[0]))[0].id,appeal);eq((await call('noxu_inbox',[0])).some(n=>n.kind==='appeal_new'),true);
 eq(await scalar('noxu_staff_decide_appeal',[appeal,'restored','Review complete; restriction lifted']),'restored');
 await as(g3);eq((await call('noxu_inbox',[0])).some(n=>n.kind==='appeal_update'),true);eq((await call('noxu_my_appeal'))[0].state,'restored');eq((await call('noxu_beta_status'))[0].state,'approved');
 await as(staff);await rejected('noxu_staff_decide_appeal',[appeal,'upheld','Already closed'],'appeal_closed');
 await call('noxu_staff_access',[g3,'restricted']);await as(g3);const stale=await scalar('noxu_submit_appeal',['Please review this subsequent restriction.']);
 await as(staff);await call('noxu_staff_access',[g3,'approved']);await call('noxu_staff_access',[g3,'restricted']);eq(await scalar('noxu_staff_decide_appeal',[stale,'restored','Different restriction; no changes']),'superseded');
 await as(g3);eq((await call('noxu_beta_status'))[0].state,'restricted');eq((await call('noxu_my_appeal'))[0].can_submit,true);
 await as(g3);await denied('select noxu_private.prune_day8()');
 await db.exec('reset role');await q("update meetup_feedback set created_at=now()-interval '366 days' where plan_id=$1",[p1]);
 await q('select noxu_private.prune_day8()');eq((await q('select count(*)::int n from meetup_feedback where plan_id=$1',[p1]))[0].n,0);
 await q("update plans set starts_at=now()-interval '15 days' where id=$1",[p1]);await as(g1);eq(await scalar('noxu_feedback_state',[p1]),'unavailable');
 await db.exec('reset role');await db.exec('set role anon');eq(await scalar('noxu_day8_health'),'noxu-day8-ok');await rejected('noxu_venue_search',['cafe','Chandigarh']);await rejected('noxu_feedback_state',[p1]);
 console.log(`Day 8 trust database: all ${checks} assertions passed.`);
}finally{await db.close()}
