import {existsSync} from 'node:fs';
if(existsSync('.env.local'))process.loadEnvFile('.env.local');
const production=process.argv.includes('--production');
const live=process.argv.includes('--live');
let failures=0;
function check(condition,label){console.log((condition?'PASS  ':'FAIL  ')+label);if(!condition)failures++;}
let supabase,app;
try{supabase=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??'');}catch{}
try{app=new URL(process.env.NEXT_PUBLIC_APP_URL??'');}catch{}
const safeOrigin=(v)=>Boolean(v&&!v.username&&!v.password&&!v.search&&!v.hash&&v.pathname==='/');
const projectOK=safeOrigin(supabase)&&supabase.protocol==='https:'&&/^[a-z0-9-]+\.supabase\.co$/i.test(supabase.hostname)&&!supabase.port;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??'';
const keyOK=key.startsWith('sb_publishable_')&&key.length>25;
check(projectOK,'Hosted Supabase project URL');
check(keyOK,'Publishable key (value never printed)');
check(safeOrigin(app)&&(app.protocol==='https:'||(!production&&app.protocol==='http:'&&['localhost','127.0.0.1'].includes(app.hostname)))&&(!production||!['localhost','127.0.0.1'].includes(app.hostname)),'Application origin'+(production?' is public HTTPS':''));
check(!Object.entries(process.env).some(([n,v])=>n.startsWith('NEXT_PUBLIC_')&&(/secret|service.?role|smtp.?pass|geoapify|resend/i.test(n)||String(v).startsWith('sb_secret_'))),'No obviously private credential in NEXT_PUBLIC_* variables');
const support=process.env.NOXU_SUPPORT_EMAIL??'';
if(production)check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(support)&&!/@example\.(com|org|test)$/i.test(support),'Organizer support email configured');
if(live){
 if(projectOK&&keyOK){
  try{const res=await fetch(new URL('/rest/v1/rpc/noxu_day10_health',supabase),{method:'POST',headers:{apikey:key,'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(8000)});check(res.ok&&await res.json()==='noxu-day10-ok','Live Day 10 migration marker');}
  catch{check(false,'Live Day 10 migration marker (network or project unavailable)');}
 }else check(false,'Live Day 10 migration marker (missing configuration)');
}
console.log('\nThis checks configuration'+(live?' and one public health RPC':'')+', not RLS, actual sessions, invite-only mode, backups, legal compliance or moderation readiness. Complete docs/LAUNCH_CHECKLIST.md.');
process.exitCode=failures?1:0;
