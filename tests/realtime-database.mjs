import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const db=new PGlite();
const ids=Array.from({length:6},(_,i)=>'da100000-0000-4000-8000-00000000000'+(i+1));
const [host,b,c,outsider,unverified,anonymous]=ids;
const q=async(sql,args=[]) => (await db.query(sql,args)).rows;
const owner=()=>db.exec('reset role');
const topic=id=>'noxu:user:'+id;
async function as(id,channel=topic(id)){await owner();await q("select set_config('request.jwt.claim.sub',$1,false),set_config('realtime.topic',$2,false)",[id,channel]);await db.exec('set role authenticated');}
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const yes=a=>{assert.ok(a);checks++};
async function deny(sql,args=[]){await assert.rejects(()=>q(sql,args));checks++}
const call=(fn,args=[])=>q('select * from public.'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+')',args);
const scalar=async(fn,args=[])=>Object.values((await call(fn,args))[0])[0];
const clear=async()=>{await owner();await db.exec('truncate realtime.messages');};
const hints=()=>q('select topic,event,payload,private from realtime.messages order by topic,event');
const expected=(...users)=>users.map(topic).sort();
const nonce=i=>'da200000-0000-4000-8000-'+String(i).padStart(12,'0');
const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
const payload={title:'Day 10 coffee',description:'Coffee at a public cafe',category:'Coffee & food',city:'Chandigarh',locality:'Sector 26',starts_at:day+'T10:30:00.000Z',duration_minutes:60,budget_min:100,budget_max:200,capacity:4,venue:'Test public cafe',venue_consent:true,consent_version:'beta-v1',venue_input:{name:'Test public cafe',city:'Chandigarh',locality:'Sector 26',address:'Sector 26 Market, Chandigarh',kind:'Cafe or restaurant'}};
try{
 // Simulated Auth, Storage and Broadcast tables; deliberately broad pre-existing policies.
 // This tests SQL privileges and trigger effects, NOT a hosted Supabase WebSocket.
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;create schema realtime;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,email text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth,storage,realtime to anon,authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;grant select,insert,update,delete on storage.objects to authenticated;
 create table realtime.messages(id uuid default gen_random_uuid(),topic text,extension text,event text,payload jsonb,private boolean);
 alter table realtime.messages enable row level security;
 grant select,insert,update,delete on realtime.messages to anon,authenticated;
 create policy existing_broad_policy on realtime.messages for all to anon,authenticated using(true) with check(true);
 create function realtime.topic() returns text language sql stable as $$select current_setting('realtime.topic',true)$$;
 create function realtime.send(payload jsonb,event text,topic text,private boolean) returns void language plpgsql as $$
 begin
 if current_setting('test.broadcast_outage',true)='yes' then raise exception 'test outage';end if;
 insert into realtime.messages(payload,event,topic,private,extension) values($1,$2,$3,$4,'broadcast');end $$;
 revoke execute on function realtime.send(jsonb,text,text,boolean) from public,anon,authenticated;
 `);
 const files=readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort();
 const migration=readFileSync('supabase/migrations/20261227_day10.sql','utf8');
 for(const f of files.filter(f=>!f.includes('day10')))await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 for(const [i,id] of ids.entries()){
  await q('insert into auth.users(id,email_confirmed_at,email,is_anonymous) values($1,case when $3 then now() else null end,$2,$4)',[id,'member'+i+'@example.test',id!==unverified,id===anonymous]);
  await q("insert into profiles(id,display_name,date_of_birth,city,interests) values($1,$2,'2000-01-01','Chandigarh',array['Coffee & food'])",[id,'Member '+i]);
  await q("insert into storage.objects(bucket_id,name) values('noxu-avatars',$1)",[id+'/avatar']);
 }
 // Existing Day 9 record must survive migration.
 await as(host);const plan=await scalar('noxu_host_save',[null,null,JSON.stringify(payload),true]);
 await owner();await db.exec(migration);await db.exec(migration);
 eq(await scalar('noxu_day10_health'),'noxu-day10-ok');
 const snapshot=()=>scalar('noxu_chat_snapshot',[plan]);
 const typing=(active)=>scalar('noxu_chat_typing',[plan,active]);
 const send=(body,n)=>scalar('noxu_chat_send',[plan,body,nonce(n)]);
 const unread=()=>call('noxu_chat_unread');
 await as(host);eq((await snapshot()).mode,'waiting');eq((await snapshot()).typing_for_ms,0);eq(await typing(true),false);
 await deny('select * from public.noxu_chat_typing');
 await deny('select noxu_private.signal_user($1,$2)',[b,'typing']);
 await as(b);const bReq=await scalar('noxu_plan_join',[plan,'','beta-v1']);eq(await typing(true),false);
 await as(c);const cReq=await scalar('noxu_plan_join',[plan,'','beta-v1']);
 await as(outsider);const dReq=await scalar('noxu_plan_join',[plan,'','beta-v1']);eq(await typing(true),false);
 await as(host);await call('noxu_request_decide',[plan,bReq,'accept']);eq(await typing(true),false);
 await call('noxu_request_decide',[plan,cReq,'accept']);eq((await snapshot()).mode,'open');
 await call('noxu_request_decide',[plan,dReq,'reject']);
 await clear();await as(host);eq(await typing(true),true);eq(await typing(true),false);
 eq((await snapshot()).typing_for_ms,0);
 // Only eligible peers receive the hint, never the sender, pending/rejected users or bystanders.
 await owner();let rows=await hints();eq(rows.map(r=>r.topic),expected(b,c));eq(rows.every(r=>r.private&&r.event==='noxu_refresh'&&JSON.stringify(r.payload)==='{"scope":"typing"}'),true);
 await as(b);yes((await snapshot()).typing_for_ms>0);eq((await hints()).map(r=>r.topic),expected(b));
 await as(b,topic(c));eq((await hints()).length,0);
 await as(outsider,topic(b));eq((await hints()).length,0);eq(await typing(true),false);
 await deny('select public.noxu_chat_snapshot($1)',[plan]);
 await as(unverified,topic(unverified));await owner();await q("insert into realtime.messages(topic,extension,event,payload,private) values($1,'broadcast','noxu_refresh','{\"scope\":\"inbox\"}',true)",[topic(unverified)]);
 await as(unverified);eq((await hints()).length,0);eq(await typing(true),false);
 await owner();await q("insert into realtime.messages(topic,extension,event,payload,private) values($1,'broadcast','noxu_refresh','{\"scope\":\"inbox\"}',true)",[topic(anonymous)]);
 await as(anonymous);eq((await hints()).length,0);
 await owner();await db.exec('drop policy existing_broad_policy on realtime.messages');
 await as(b);eq((await hints()).map(r=>r.topic),expected(b));
 await as(b,topic(c));eq((await hints()).length,0);
 await owner();await db.exec('create policy existing_broad_policy on realtime.messages for all to anon,authenticated using(true) with check(true)');
 await as(b);await deny("insert into realtime.messages(topic,extension,event,payload,private) values($1,'broadcast','noxu_refresh','{}',true)",[topic(b)]);
 await deny("insert into realtime.messages(topic,extension,event,payload,private) values($1,'broadcast','noxu_refresh','{}',true)",[topic(c)]);
 eq((await q("update realtime.messages set payload='{}' returning id")).length,0);
 eq((await q('delete from realtime.messages returning id')).length,0);
 await owner();await db.exec('set role anon');eq((await hints()).length,0);
 await deny('select public.noxu_chat_typing($1,true)',[plan]);await deny('select public.noxu_chat_unread()');
 eq(await scalar('noxu_day10_health'),'noxu-day10-ok');
 // Expire typing without waiting. A revoked actor cannot read or signal a group.
 await owner();await q("update noxu_chat_typing set expires_at=now()-interval '1 second',last_signal_at=now()-interval '10 seconds' where actor_id=$1",[host]);
 await as(b);eq((await snapshot()).typing_for_ms,0);
 await clear();await as(host);eq(await typing(true),true);eq(await typing(false),true);
 await as(b);eq((await snapshot()).typing_for_ms,0);
 await owner();await q("update noxu_chat_typing set last_signal_at=now()-interval '10 seconds' where actor_id=$1",[host]);
 await as(host);eq(await typing(true),true);
 await clear();await as(host);const message=await send('Test private message content',1);eq(await send('Test private message content',1),message);
 await owner();rows=await hints();eq(rows.map(r=>r.topic),expected(host,b,c));eq(rows.every(r=>r.private&&r.event==='noxu_refresh'&&JSON.stringify(r.payload)==='{"scope":"conversation"}'),true);
 await as(b);eq((await snapshot()).typing_for_ms,0);eq((await snapshot()).messages[0].body,'Test private message content');eq(await unread(),[{plan_id:plan}]);
 await as(host);eq(await unread(),[]);
 await clear();await as(b);await call('noxu_chat_ack',[plan,message]);eq(await unread(),[]);
 await owner();eq((await hints()).map(r=>r.topic),expected(b));
 // If Broadcast fails, a message still commits and unread/fallback reads work.
 await clear();await q("select set_config('test.broadcast_outage','yes',false)");
 await as(c);const m2=await send('Fallback delivery',2);
 await owner();eq((await hints()).length,0);await q("select set_config('test.broadcast_outage','no',false)");
 await as(b);yes((await snapshot()).messages.some(m=>m.id===m2));eq(await unread(),[{plan_id:plan}]);
 // Block/report on the upgraded schema; a former member must not gain access via a live hint.
 await clear();await as(b);const report=await scalar('noxu_chat_report',[plan,m2,'harassment','Test report on a real message',true]);yes(report);
 await deny('select public.noxu_chat_snapshot($1)',[plan]);eq(await typing(true),false);
 await owner();yes((await hints()).some(r=>r.topic===topic(b)&&r.payload.scope==='membership'));
 yes((await hints()).every(r=>Object.keys(r.payload).length===1&&!JSON.stringify(r.payload).includes('Fallback delivery')));
 // Reset this fictional fixture with owner privileges to exercise a separate removal path.
 await q('delete from member_blocks where blocker=$1 and blocked=$2',[b,c]);
 await q("update plan_requests set state='accepted',approved_at=now() where id in ($1,$2)",[bReq,cReq]);
 // Membership revoked while connected: further authorized reads fail, no typing.
 await as(host);await call('noxu_request_decide',[plan,bReq,'remove']);
 await as(b);eq(await typing(true),false);eq(await unread(),[]);await deny('select public.noxu_chat_snapshot($1)',[plan]);
 await as(host);eq((await snapshot()).mode,'waiting');
 await owner();yes((await hints()).some(r=>r.topic===topic(b)&&r.payload.scope==='membership'));
 // Group mode changed and read-only/expiry gates continue to work on migrated schema.
 await q("update plan_requests set state='accepted',approved_at=now() where id=$1",[bReq]);
 await q("update plans set starts_at=now()-interval '4 hours' where id=$1",[plan]);
 await as(host);eq((await snapshot()).mode,'read_only');eq(await typing(true),false);eq((await snapshot()).typing_for_ms,0);
 await owner();await q("update plans set starts_at=now()-interval '26 hours' where id=$1",[plan]);
 await as(host);await deny('select public.noxu_chat_snapshot($1)',[plan]);
 await owner();await q("update noxu_chat_typing set last_signal_at=now()-interval '2 days'");
 await q('select noxu_private.prune_day10()');eq((await q('select * from noxu_chat_typing')).length,0);
 // Rerun migration without losing records or relaxing prior restrictions.
 await db.exec(migration);eq((await q('select id from plan_messages where plan_id=$1',[plan])).length,2);
 await as(b);await deny('select * from public.plan_messages');await deny('select * from public.noxu_chat_typing');await deny('select * from public.noxu_message_evidence');
 console.log('Day 10 Realtime database: '+checks+' assertions passed.');
}finally{await db.close();}
