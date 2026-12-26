/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync,spawnSync}=require('node:child_process');
const ts=require('typescript');
let n=0;
const eq=(a,b)=>{assert.deepEqual(a,b);n++};
function load(file){
 const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const m={exports:{}};new Function('module','exports','require',js)(m,m.exports,require);return m.exports;
}
const {readProfile}=load('src/lib/account.ts');
const {inviteState}=load('src/lib/pilot.ts');
const {supabaseConfig,appOrigin}=load('src/lib/supabase/config.ts');
const input=new FormData();input.set('date_of_birth','2000-01-01');input.set('city','Chandigarh');input.append('interests','Coffee & food');
for(const display_name of ['https://test.com','@contact','name@example.test','Contact 9876543210','a\nb']){
 input.set('display_name',display_name);eq(Boolean(readProfile(input).error),true);
}
input.set('display_name','ਭਵਿਆ Rathore');eq(readProfile(input).data.display_name,'ਭਵਿਆ Rathore');
const future={id:'1',hint:'abcdef',expires_at:'2099-01-01',redeemed_at:null,revoked_at:null};
eq(inviteState(future,Date.parse('2026-12-26')),'Available');
eq(inviteState({...future,expires_at:'2020-01-01'}),'Expired');
eq(inviteState({...future,revoked_at:'2026-01-01'}),'Revoked');
eq(inviteState({...future,redeemed_at:'2026-01-01'}),'Used');
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test_value_valid_length';
for(const url of ['http://abc.supabase.co','https://abc.supabase.co.evil.test','https://user:pass@abc.supabase.co','https://abc.supabase.co:444','https://abc.supabase.co/path','https://abc.supabase.co?key=secret']){
 process.env.NEXT_PUBLIC_SUPABASE_URL=url;assert.throws(supabaseConfig);n++;
}
process.env.NEXT_PUBLIC_SUPABASE_URL='https://abc.supabase.co/';eq(supabaseConfig().url,'https://abc.supabase.co');
process.env.NEXT_PUBLIC_APP_URL='http://localhost:3000';eq(appOrigin(),'http://localhost:3000');
process.env.NEXT_PUBLIC_APP_URL='https://app.example.test/auth';assert.throws(appOrigin);n++;
const source=fs.readFileSync('src/app/api/venues/search/route.ts','utf8');
eq(source.includes("request.headers.get('origin')!==appOrigin()"),true);
eq(source.includes("search(request.nextUrl.searchParams.get('q')??'',request.nextUrl.searchParams.get('city')??'',false)"),true);
const headers=fs.readFileSync('next.config.ts','utf8');
for(const h of ['Content-Security-Policy','Permissions-Policy','X-Robots-Tag','Strict-Transport-Security'])eq(headers.includes(h),true);
const env={...process.env,NEXT_PUBLIC_APP_URL:'https://noxu.example.test',NOXU_SUPPORT_EMAIL:'organizer@noxu.example.test'};
// The script must not echo configured values.
const out=execFileSync(process.execPath,['scripts/check-launch.mjs','--production'],{env,encoding:'utf8'});eq(out.includes(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),false);
eq(spawnSync(process.execPath,['scripts/check-launch.mjs','--production'],{env:{...env,NEXT_PUBLIC_APP_URL:'http://localhost:3000'}}).status,1);
eq(fs.readFileSync('.gitignore','utf8').includes('.env*'),true);
console.log('Day 9 launch validation: '+n+' assertions passed.');
