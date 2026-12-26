/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const js=ts.transpileModule(fs.readFileSync('src/lib/realtime.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const m={exports:{}};new Function('module','exports','require',js)(m,m.exports,require);
const {readRefreshScope,needsRealtime,typingMillis}=m.exports;
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
for(const scope of ['inbox','conversation','typing','membership'])eq(readRefreshScope({scope}),scope);
for(const bad of [null,undefined,'typing',[],{scope:'message'},{scope:'reconnect'},{scope:'typing',body:'private'},{scope:42},{}])eq(readRefreshScope(bad),null);
for(const path of ['/chat','/chat/123','/explore','/profile','/inbox','/account/privacy','/beta','/admin/pilot'])eq(needsRealtime(path),true);
for(const path of ['/','/login','/register','/chatty','/explorer','/auth/callback','/privacy'])eq(needsRealtime(path),false);
for(const [value,ms] of [[-1,0],[1234,1234],[7000,6000],[NaN,0],[Infinity,0],[null,0],['4000',0]])eq(typingMillis(value),ms);
const provider=fs.readFileSync('src/components/communication/RealtimeProvider.tsx','utf8');
eq(provider.includes('private:true'),true);eq(provider.includes("client.channel('noxu:user:'+uid"),true);
eq(provider.includes(".on('broadcast',{event:'noxu_refresh'}"),true);
eq(provider.includes("postgres_changes"),false);
eq(fs.readFileSync('next.config.ts','utf8').includes('wss://*.supabase.co'),true);
console.log('Day 10 realtime validation: '+checks+' assertions passed.');
