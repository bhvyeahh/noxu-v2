import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const db=new PGlite();
const ids=Array.from({length:10},(_,i)=>'d9000000-0000-4000-8000-0000000000'+String(i+1).padStart(2,'0'));
const [host,g1,g2,g3,staff,newGuest,newGuest2,newGuest3,unconfirmed,anonymous]=ids;
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const yes=(a)=>{assert.ok(a);checks++};
const q=async(sql,args=[]) => (await db.query(sql,args)).rows;
const owner=()=>db.exec('reset role');
async function as(id){await owner();await q("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');}
const call=(fn,args=[])=>q('select * from public.'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+')',args);
const scalar=async(fn,args=[])=>Object.values((await call(fn,args))[0])[0];
async function denied(fn,args=[],reason){await assert.rejects(()=>call(fn,args),reason?new RegExp(reason):undefined);checks++;}
async function noSQL(sql,args=[]){await assert.rejects(()=>q(sql,args));checks++;}
const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
const payload={title:'Pilot coffee',description:'Coffee in a public cafe',category:'Coffee & food',city:'Chandigarh',locality:'Sector 26',starts_at:day+'T10:30:00.000Z',duration_minutes:60,budget_min:100,budget_max:200,capacity:4,venue:'Test public cafe',venue_consent:true,consent_version:'beta-v1',venue_input:{name:'Test public cafe',city:'Chandigarh',locality:'Sector 26',address:'Sector 26 Market, Chandigarh',kind:'Cafe or restaurant'}};
const save=(publish=true)=>scalar('noxu_host_save',[null,null,JSON.stringify(payload),publish]);
const request=(plan)=>scalar('noxu_plan_join',[plan,'Hello','beta-v1']);
const decide=(plan,req,decision)=>call('noxu_request_decide',[plan,req,decision]);
const beta=async()=>(await call('noxu_beta_status'))[0];
const status=async()=>(await call('noxu_pilot_status'))[0];
async function add(id,i,confirmed=true,anon=false,photo=true){
 await owner();
 await q('insert into auth.users(id,email_confirmed_at,email,is_anonymous) values($1,case when $3 then now() else null end,$2,$4)',[id,'member'+i+'@example.test',confirmed,anon]);
 await q("insert into profiles(id,display_name,date_of_birth,city,interests) values($1,$2,'2000-01-01','Chandigarh',array['Coffee & food'])",[id,'Member '+i]);
 if(photo)await q("insert into storage.objects(bucket_id,name) values('noxu-avatars',$1)",[id+'/avatar']);
}
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,email text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth,storage to anon,authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;grant select,insert,update,delete on storage.objects to authenticated;`);
 const files=readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort();
 const migration=readFileSync('supabase/migrations/20261226_day9.sql','utf8');
 for(const f of files.filter(f=>!f.includes('day9')&&!f.includes('day10')))await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 for(let i=0;i<5;i++)await add(ids[i],i);
 await q('insert into beta_admins(user_id) values($1)',[staff]);
 await q("update profiles set display_name='member@example.test' where id=$1",[host]);
 await as(host);const oldPlan=await save();
 await as(g1);const r1=await request(oldPlan);await as(g2);const r2=await request(oldPlan);await as(g3);const r3=await request(oldPlan);
 await as(host);await decide(oldPlan,r1,'accept');await decide(oldPlan,r2,'accept');
 await owner();await db.exec(migration);await db.exec(migration);
 eq(await scalar('noxu_day9_health'),'noxu-day9-ok');
 await as(host);eq((await status()).invite_only,false);eq((await beta()).state,'approved');eq((await call('noxu_plan_host',[oldPlan]))[0].display_name,'Noxu member');
 await noSQL('update profiles set display_name=$1 where id=$2',['Contact @someone',host]);await q('update profiles set display_name=$1 where id=$2',['Host example',host]);
 await as(g1);eq((await call('noxu_meetup',[oldPlan]))[0].ready,true);
 await denied('noxu_staff_pilot');await denied('noxu_staff_pilot_settings',[true,false]);await denied('noxu_staff_create_invite');await denied('noxu_staff_privacy',[0]);
 for(const table of ['pilot_members','pilot_invites','pilot_invite_attempts','noxu_pilot_settings','privacy_deletion_requests'])await noSQL('select * from public.'+table);
 await as(staff);await denied('noxu_staff_create_invite',[],'invite_mode_required');
 await call('noxu_staff_pilot_settings',[true,false]);eq((await scalar('noxu_staff_pilot')).admitted,5);
 const code=await scalar('noxu_staff_create_invite');yes(/^nx-[0-9a-f]{32}$/.test(code));
 const revoked=await scalar('noxu_staff_create_invite');const expiring=await scalar('noxu_staff_create_invite');const usable=await scalar('noxu_staff_create_invite');
 const second=await scalar('noxu_staff_create_invite');
 const overview=await scalar('noxu_staff_pilot');eq(overview.active_invites,5);
 yes(!JSON.stringify(overview).includes(code));yes(!JSON.stringify(overview).includes('token_hash'));
 await call('noxu_staff_revoke_invite',[overview.invites.find(i=>i.hint===revoked.slice(-6)).id]);
 await owner();await q("update pilot_invites set expires_at=now()-interval '1 minute' where hint=$1",[expiring.slice(-6)]);
 eq((await q('select token_hash from pilot_invites where hint=$1',[code.slice(-6)]))[0].token_hash.length,64);
 await add(newGuest,5);await add(newGuest2,6);await add(newGuest3,7,true,false,false);await add(unconfirmed,8,false);await add(anonymous,9,true,true);
 await as(newGuest);eq((await beta()).state,'pending');eq((await status()).admitted,false);
 eq((await q('select id from public.plans')).length,0);
 await denied('noxu_plan_join',[oldPlan,'','beta-v1'],'beta_required');await denied('noxu_host_save',[null,null,JSON.stringify(payload),true],'beta_required');
 eq(await scalar('noxu_claim_invite',[code,false]),'ack_required');eq(await scalar('noxu_claim_invite',[revoked,true]),'invalid');eq(await scalar('noxu_claim_invite',[expiring,true]),'invalid');
 eq(await scalar('noxu_claim_invite',[code,true]),'admitted');eq((await beta()).state,'approved');eq((await status()).admitted,true);
 await as(newGuest2);eq(await scalar('noxu_claim_invite',[code,true]),'invalid');for(let i=0;i<4;i++)eq(await scalar('noxu_claim_invite',['wrong',true]),'invalid');
 eq(await scalar('noxu_claim_invite',[usable,true]),'limited');await owner();await q("update pilot_invite_attempts set window_start=now()-interval '16 minutes' where user_id=$1",[newGuest2]);
 await as(newGuest2);eq(await scalar('noxu_claim_invite',[usable,true]),'admitted');
 await as(newGuest3);eq(await scalar('noxu_claim_invite',[second,true]),'ineligible');await owner();await q("insert into storage.objects(bucket_id,name) values('noxu-avatars',$1)",[newGuest3+'/avatar']);
 await as(newGuest3);eq(await scalar('noxu_claim_invite',[second,true]),'admitted');
 await as(unconfirmed);eq(await scalar('noxu_confirmed_session'),false);eq((await q('select id from profiles')).length,0);eq((await q('select name from storage.objects')).length,0);
 await noSQL("insert into storage.objects(bucket_id,name) values('noxu-avatars',$1)",[unconfirmed+'/avatar']);
 await denied('noxu_account_export',[],'profile_required');
 await as(anonymous);eq(await scalar('noxu_confirmed_session'),false);eq((await q('select id from profiles')).length,0);await denied('noxu_account_export',[],'profile_required');
 await as(staff);await call('noxu_staff_pilot_settings',[true,true]);eq((await status()).activity_paused,true);await denied('noxu_staff_access',[staff,'restricted'],'staff_protected');await denied('noxu_request_deletion',[true],'staff_protected');
 await as(host);await denied('noxu_host_save',[null,null,JSON.stringify(payload),true],'pilot_paused');const draft=await save(false);eq((await call('noxu_host_get',[draft]))[0].status,'draft');
 await denied('noxu_request_decide',[oldPlan,r3,'accept'],'pilot_paused');
 await as(newGuest);await denied('noxu_plan_join',[oldPlan,'','beta-v1'],'pilot_paused');
 eq((await q('select id from plans where id=$1',[oldPlan])).length,1);
 await as(g1);eq((await scalar('noxu_chat_snapshot',[oldPlan])).mode,'open');
 await call('noxu_chat_send',[oldPlan,'Private participant message','12345678-0000-4000-8000-000000000001']);
 await as(g2);await call('noxu_chat_send',[oldPlan,'Other participant message','12345678-0000-4000-8000-000000000002']);
 // Export uses the authenticated caller only; no private messages or reports of others.
 await as(g1);const exported=await scalar('noxu_account_export');eq(exported.profile.id,g1);eq(exported.email,'member1@example.test');eq(exported.sent_messages.length,1);eq(exported.sent_messages[0].body,'Private participant message');eq(exported.hosted_plans.length,0);yes(!JSON.stringify(exported).includes('Other participant message'));yes(!JSON.stringify(exported).includes('member2@example.test'));
 await as(host);await decide(oldPlan,r3,'reject');eq((await call('noxu_host_requests',[oldPlan])).find(r=>r.request_id===r3).state,'rejected');
 await as(staff);await call('noxu_staff_pilot_settings',[true,false]);
 await as(newGuest);const newPlan=await save();await as(g3);const req=await request(newPlan);await as(newGuest);await decide(newPlan,req,'accept');
 await denied('noxu_request_deletion',[false],'confirmation_required');
 await call('noxu_request_deletion',[true]);eq((await status()).deletion_pending,true);eq((await beta()).state,'pending');eq((await call('noxu_host_get',[newPlan]))[0].status,'cancelled');
 await denied('noxu_host_save',[null,null,JSON.stringify(payload),true],'beta_required');eq((await scalar('noxu_account_export')).deletion_request.state,'pending');eq((await call('noxu_my_privacy'))[0].state,'pending');
 await as(g3);eq((await call('noxu_my_privacy')).length,0);eq((await call('noxu_my_request',[newPlan]))[0].state,'cancelled');
 await as(newGuest);await call('noxu_withdraw_deletion');eq((await beta()).state,'approved');eq((await call('noxu_host_get',[newPlan]))[0].status,'cancelled');
 await call('noxu_request_deletion',[true]);await as(staff);
 eq((await call('noxu_staff_privacy',[0]))[0].user_id,newGuest);await call('noxu_staff_privacy_review',[newGuest,'reviewing','Review in progress']);
 await as(newGuest);await denied('noxu_withdraw_deletion',[],'privacy_closed');eq((await call('noxu_my_privacy'))[0].state,'reviewing');
 await as(staff);await call('noxu_staff_privacy_review',[newGuest,'declined','Contact organizer to clarify request']);await as(newGuest);eq((await beta()).state,'approved');eq((await call('noxu_my_privacy'))[0].state,'declined');
 // Existing restriction never disappears on privacy withdrawal or admission.
 await as(staff);await call('noxu_staff_access',[g3,'restricted']);await as(g3);eq((await beta()).state,'restricted');await call('noxu_request_deletion',[true]);await call('noxu_withdraw_deletion');eq((await beta()).state,'restricted');
 // Simulate owner restriction of a staff account; its role must not override the restriction.
 await owner();await q("insert into beta_access(user_id,state) values($1,'restricted')",[staff]);await as(staff);eq((await beta()).is_admin,false);await denied('noxu_staff_pilot',[],'staff_required');
 await owner();await q('delete from beta_access where user_id=$1',[staff]);await as(staff);await call('noxu_staff_pilot_settings',[true,true]);await owner();await db.exec(migration);await as(staff);eq((await status()).invite_only,true);eq((await status()).activity_paused,true);eq((await scalar('noxu_staff_pilot')).admitted,8);
 // Auth deletion cannot make an old invite reusable (redeemed_at survives FK).
 await owner();await q('delete from auth.users where id=$1',[newGuest2]);await as(staff);eq((await scalar('noxu_staff_pilot')).invites.find(i=>i.hint===usable.slice(-6)).redeemed_at!==null,true);
 await owner();await q("update pilot_invites set expires_at=now()-interval '31 days' where hint=$1",[expiring.slice(-6)]);await q('select noxu_private.prune_day9()');eq((await q('select id from pilot_invites where hint=$1',[expiring.slice(-6)])).length,0);
 await db.exec('set role anon');await denied('noxu_account_export');await denied('noxu_staff_pilot');eq(await scalar('noxu_day9_health'),'noxu-day9-ok');
 console.log('Day 9 launch database: '+checks+' assertions passed.');
}finally{await db.close();}
