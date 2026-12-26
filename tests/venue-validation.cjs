/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const vm=require('node:vm');
function load(name,requires={}){
 const code=ts.transpileModule(fs.readFileSync('src/lib/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const ctx={exports:{},require:p=>requires[p],URL,URLSearchParams,Date,Number,TextEncoder};
 vm.runInNewContext(code,ctx);return ctx.exports;
}
const account=load('account'),safety=load('safety'),v=load('venues',{'./account':account,'./safety':safety});
const venue={name:'Public coffee place',city:'Chandigarh',locality:'Sector 26',address:'Public market Sector 26',kind:'Cafe or restaurant'};
let checks=0;const eq=(a,b)=>{assert.equal(a,b);checks++};
eq(v.validVenue(venue),true);
eq(v.validVenue({...venue,name:''}),false);
eq(v.validVenue({...venue,kind:'Apartment'}),false);
eq(v.validVenue({...venue,city:'Delhi'}),false);
eq(v.validVenue({...venue,address:'Flat 123, private residence'}),false);
eq(v.validVenue({...venue,address:'hotel room 5'}),false);
eq(v.validVenue({...venue,address:'https://example.test'}),false);
eq(v.validVenue({...venue,address:'Contact 9876543210'}),false);
eq(v.validVenue({...venue,address:'Mail test@example.test'}),false);
eq(v.validVenue({...venue,address:'a'.repeat(201)}),false);
const map=new URL(v.mapUrl('Cafe & tea','Public Market','Chandigarh'));
eq(map.hostname,'www.google.com');eq(map.searchParams.get('query'),'Cafe & tea, Public Market, Chandigarh, India');
const url=v.providerUrl('Cafe & tea');
eq(url.hostname,'api.geoapify.com');eq(url.pathname,'/v2/places');eq(url.searchParams.get('name'),'Cafe & tea');eq(url.searchParams.has('apiKey'),false);eq(url.searchParams.get('limit'),'10');
const props={name:venue.name,formatted:venue.address,city:venue.city,suburb:venue.locality,country_code:'in',categories:['catering','catering.cafe'],lat:30.7,lon:76.8};
const fixture=(...p)=>({features:p.map(properties=>({properties}))});
const result=v.parsePlaces(fixture(props),'Chandigarh');
eq(result.length,1);eq(result[0].kind,'Cafe or restaurant');eq(Object.hasOwn(result[0],'lat'),false);eq(Object.hasOwn(result[0],'lon'),false);
eq(v.parsePlaces(fixture(props,props),'Chandigarh').length,1);
eq(v.parsePlaces(fixture({...props,categories:['residential']}),'Chandigarh').length,0);
eq(v.parsePlaces(fixture({...props,country_code:'us'}),'Chandigarh').length,0);
eq(v.parsePlaces(fixture({...props,city:'Delhi'}),'Chandigarh').length,0);
eq(v.parsePlaces(fixture({...props,name:''}),'Chandigarh').length,0);
eq(v.parsePlaces(null,'Chandigarh').length,0);
eq(v.parsePlaces(fixture({...props,formatted:'https://bad.example'}),'Chandigarh').length,0);
console.log(`Day 8 venue validation: all ${checks} assertions passed.`);
