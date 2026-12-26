/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const vm=require('node:vm');
function load(name,requires={}){
  const output=ts.transpileModule(fs.readFileSync('src/lib/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const ctx={exports:{},require:(p)=>requires[p],Date,Intl,Number,URLSearchParams,FormData,TextEncoder};
  vm.runInNewContext(output,ctx);return ctx.exports;
}
const account=load('account'),plans=load('plans',{'./account':account}),h=load('hosting',{'./account':account,'./plans':plans});
const now=new Date('2026-12-25T12:00:00Z');
const payload={title:'Coffee at sunset',description:'Coffee and good conversation',category:'Coffee & food',city:'Chandigarh',locality:'Sector 26',date:'2026-12-26',time:'17:30',duration_minutes:'90',budget_min:'100',budget_max:'250',capacity:'5',venue:'Public cafe',intent:'publish'};
let n=0;
function check(fn){fn();n++;}
function read(p={}){const f=new FormData();Object.entries({...payload,...p}).forEach(([k,v])=>f.set(k,v));return h.readHostPlan(f,now);}
check(()=>assert.equal(h.parseIst('2026-12-26','17:30').toISOString(),'2026-12-26T12:00:00.000Z'));
check(()=>assert.equal(h.parseIst('2026-02-30','14:00'),null));
check(()=>assert.equal(h.parseIst('2026-12-26','24:00'),null));
check(()=>assert.equal(h.parseIst('2026-12-26','10:60'),null));
check(()=>assert.equal(h.istFields('2026-12-25T20:00:00Z').date,'2026-12-26'));
check(()=>assert.equal(h.dateBounds(now).min,'2026-12-25'));
check(()=>assert.equal(read().data.payload.starts_at,'2026-12-26T12:00:00.000Z'));
check(()=>assert.equal(read().data.payload.capacity,5));
check(()=>assert.equal(read().data.publish,true));
check(()=>assert.equal(read().data.id,null));
check(()=>assert.equal(read({intent:'draft',venue:''}).data.publish,false));
check(()=>assert.ok(read({venue:''}).error));
check(()=>assert.ok(read({title:' A '}).error));
check(()=>assert.ok(read({description:''}).error));
check(()=>assert.ok(read({category:'other'}).error));
check(()=>assert.ok(read({city:'Delhi'}).error));
check(()=>assert.ok(read({locality:'x'}).error));
check(()=>assert.ok(read({date:'2026-12-24'}).error));
check(()=>assert.ok(read({date:'2027-06-01'}).error));
check(()=>assert.ok(read({duration_minutes:'14'}).error));
check(()=>assert.ok(read({duration_minutes:'721'}).error));
check(()=>assert.ok(read({capacity:'31'}).error));
check(()=>assert.ok(read({capacity:'2.5'}).error));
check(()=>assert.ok(read({capacity:'2e1'}).error));
check(()=>assert.ok(read({budget_min:'300'}).error));
check(()=>assert.ok(read({budget_min:''}).error));
check(()=>assert.ok(read({budget_max:'100001'}).error));
check(()=>assert.ok(read({intent:'cancel'}).error));
check(()=>assert.ok(read({plan_id:'wrong',revision:'1'}).error));
check(()=>assert.ok(read({plan_id:'d4000000-0000-4000-8000-000000000001',revision:'0'}).error));
check(()=>assert.equal(read({plan_id:'d4000000-0000-4000-8000-000000000001',revision:'2'}).data.revision,2));
check(()=>assert.equal(h.tabValue('unknown'),'all'));
check(()=>assert.equal(h.tabValue('drafts'),'drafts'));
check(()=>assert.equal(h.canEdit({status:'cancelled',starts_at:'2027-01-01'},now),false));
check(()=>assert.equal(h.canEdit({status:'published',starts_at:'2026-12-20'},now),false));
check(()=>assert.equal(h.canEdit({status:'draft',starts_at:'2026-12-20'},now),true));
check(()=>assert.equal(h.hostLabel({status:'published',starts_at:'2026-12-20'},now),'Started / past'));
check(()=>assert.equal(h.formatDuration(90),'1h 30m'));
check(()=>assert.equal(h.formatDuration(60),'1h'));
console.log(`Day 5 hosting: all ${n} assertions passed.`);
