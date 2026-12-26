import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Isolated in-memory PostgreSQL. No Supabase connection or secrets.
// Model the auth roles/uid and storage schema needed by the migrations.
const db=new PGlite();
let checks=0;
const a='a0000000-0000-4000-8000-000000000001',b='b0000000-0000-4000-8000-000000000002',c='c0000000-0000-4000-8000-000000000003';
const read=name=>readFileSync('supabase/migrations/'+name,'utf8');
const q=async(sql,params=[])=> (await db.query(sql,params)).rows;
const eq=(actual,expected)=>{assert.deepEqual(actual,expected);checks++};
async function denied(sql,params=[]){await assert.rejects(()=>db.query(sql,params));checks++}
async function asUser(id){await db.exec('reset role');await q("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated')}
const payload={title:'Coffee after work',description:'Meet in a public cafe',category:'Coffee & food',city:'Chandigarh',locality:'Sector 26',starts_at:new Date(Date.now()+86400000).toISOString(),duration_minutes:90,budget_min:100,budget_max:250,capacity:5,venue:'PRIVATE TEST VENUE'};
const save=(id,revision,publish,patch={})=>q('select public.noxu_host_save($1,$2,$3,$4) as id',[id,revision,JSON.stringify({...payload,...patch}),publish]);
const get=id=>q('select * from public.noxu_host_get($1)',[id]);
const discover=id=>q('select id,title,duration_minutes from public.plans where id=$1',[id]);
try{
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
    alter table storage.objects enable row level security;
  `);
  await db.exec(read('20261216_day3.sql'));
  await db.exec(read('20261216_day4.sql'));
  await db.exec(read('20261225_day5.sql'));
  await db.exec(read('20261225_day5.sql')); // migration can be rerun
  await q("insert into auth.users(id,email_confirmed_at) values($1,now()),($2,now()),($3,now())",[a,b,c]);
  await q("insert into public.profiles(id,display_name,date_of_birth,city,interests) values($1,'Host A','2000-01-01','Chandigarh',array['Coffee & food']),($2,'Guest B','2000-01-01','Mohali',array['Gaming'])",[a,b]);
  await asUser(a);
  const [{id}]=await save(null,null,false,{venue:''});
  eq((await get(id))[0].status,'draft');
  eq((await get(id))[0].venue,'');
  eq((await discover(id)).length,0); // even owner uses the private RPC for drafts
  eq((await q("select * from public.noxu_host_list('drafts',0)")).length,1);
  await denied('select host_id from public.plans');
  await denied('select venue from public.plan_venues');
  await denied("update public.plans set title='Direct change' where id=$1",[id]);
  await denied('delete from public.plans where id=$1',[id]);
  await asUser(b);
  eq((await get(id)).length,0);
  eq((await discover(id)).length,0);
  eq((await q('select * from public.noxu_plan_host($1)',[id])).length,0);
  eq((await q("select * from public.noxu_host_list('all',0)")).length,0);
  await assert.rejects(()=>save(id,1,true));checks++;
  await denied('select public.noxu_host_cancel($1,1)',[id]);
  await asUser(a);
  await assert.rejects(()=>save(id,1,true,{venue:''}));checks++;
  await assert.rejects(()=>save(id,1,true,{budget_max:50}));checks++;
  await assert.rejects(()=>save(id,1,true,{capacity:31}));checks++;
  await assert.rejects(()=>save(id,1,true,{starts_at:'2020-01-01T10:00:00.000Z'}));checks++;
  eq((await save(id,1,true))[0].id,id);
  eq((await get(id))[0].revision,2);
  eq((await get(id))[0].venue,payload.venue);
  eq((await q('select * from public.noxu_plan_host($1)',[id]))[0],{display_name:'Host A',is_host:true});
  eq((await discover(id))[0].duration_minutes,90);
  await assert.rejects(()=>save(id,1,true));checks++; // stale client
  await assert.rejects(()=>save(id,2,false));checks++; // no published-to-draft downgrade
  eq((await get(id))[0].revision,2);
  await asUser(b);
  eq((await discover(id))[0].title,payload.title);
  eq((await q('select * from public.noxu_plan_host($1)',[id]))[0],{display_name:'Host A',is_host:false});
  eq((await get(id)).length,0);
  await denied('select * from public.plan_venues');
  await q('insert into public.saved_plans(user_id,plan_id) values($1,$2)',[b,id]);
  await asUser(c);
  eq((await discover(id)).length,0);
  eq((await q('select * from public.noxu_plan_host($1)',[id])).length,0);
  await assert.rejects(()=>save(null,null,true));checks++; // no profile
  await asUser(a);
  eq((await save(id,2,true,{title:'Updated meetup'}))[0].id,id);
  eq((await get(id))[0].title,'Updated meetup');
  eq((await q('select public.noxu_host_cancel($1,3) as id',[id]))[0].id,id);
  eq((await get(id))[0].status,'cancelled');
  await assert.rejects(()=>save(id,4,true));checks++; // cancelled cannot be reopened
  await denied('select public.noxu_host_cancel($1,4)',[id]);
  await asUser(b);
  eq((await discover(id)).length,0);
  eq((await q('select * from public.noxu_plan_host($1)',[id])).length,0);
  eq((await q('select plan_id from public.saved_plans where user_id=$1',[b])).length,1); // preserved bookmark
  await db.exec('reset role; set role anon');
  await denied('select * from public.noxu_host_get($1)',[id]);
  await denied('select * from public.noxu_plan_host($1)',[id]);
  eq((await q('select public.noxu_day5_health() as marker'))[0].marker,'noxu-day5-ok');
  console.log(`Day 5 database: ${checks} assertions passed in isolated PostgreSQL (mock Auth/storage roles).`);
} finally{await db.close();}
