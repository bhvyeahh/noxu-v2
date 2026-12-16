/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');
const fs=require('node:fs');const ts=require('typescript');const vm=require('node:vm');
function load(name,req){const code=ts.transpileModule(fs.readFileSync('src/lib/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const ctx={exports:{},require:req,Date,Intl,URLSearchParams,Number};vm.runInNewContext(code,ctx);return ctx.exports;}
const a=load('account');const p=load('plans',()=>a);
assert.equal(p.filters({},'Mohali').city,'Mohali');
assert.equal(p.filters({city:'all'},'Mohali').city,'all');
assert.equal(p.filters({city:'Delhi',category:'unknown'},'Kharar').category,'all');
assert.equal(p.filters({q:['x','y']},'Mohali').q,'');
assert.equal(p.filters({page:'-2'},'Mohali').page,1);
assert.equal(p.filters({page:'2'},'Mohali').page,2);
assert.equal(p.filters({q:' x '.repeat(100)},'Mohali').q.length,80);
const now=new Date('2026-12-16T20:00:00Z'); // Dec 17, 1:30 AM IST
assert.equal(p.dateRange('today',now).to,'2026-12-17T18:30:00.000Z');
assert.equal(p.dateRange('tomorrow',now).from,'2026-12-17T18:30:00.000Z');
assert.equal(p.dateRange('weekend',now).from,'2026-12-18T18:30:00.000Z');
assert.equal(p.dateRange('weekend',now).to,'2026-12-20T18:30:00.000Z');
assert.equal(p.dateRange('weekend',new Date('2026-12-20T07:00:00Z')).to,'2026-12-20T18:30:00.000Z');
assert.equal(p.dateRange('any',now).to,null);
assert.equal(p.uuidValid('d4000000-0000-4000-8000-000000000001'),true);
assert.equal(p.uuidValid('bad'),false);
assert.equal(p.formatBudget({budget_min:0,budget_max:0}),'Free');
assert.equal(p.formatBudget({budget_min:100,budget_max:200}),'₹100–₹200');
assert.ok(p.exploreHref(p.filters({q:'a & b'},'Mohali')).includes('q=a+%26+b'));
console.log('Day 4 discovery: all 18 assertions passed.');
