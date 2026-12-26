import { CITIES, INTERESTS } from './account';
export const PLAN_COLUMNS = 'id,title,description,category,city,locality,starts_at,budget_min,budget_max,capacity,duration_minutes' as const;
export type Plan = { id:string; title:string; description:string; category:string; city:string; locality:string; starts_at:string; budget_min:number; budget_max:number; capacity:number;duration_minutes:number };
export type Search = Record<string,string|string[]|undefined>;
export const PAGE_SIZE=12;
const DAY=86400000, IST=19800000;
export const DATE_FILTERS=['any','today','tomorrow','weekend'] as const;
export function filters(input:Search, defaultCity:string){
 const first=(key:string):string=>{const value=input[key];return typeof value==='string'?value:'';};
 const city=first('city'), category=first('category'), when=first('when'), q=first('q');
 const page=Number(first('page'));
 return {city: city==='all'||(CITIES as readonly string[]).includes(city)?city:defaultCity,category:(INTERESTS as readonly string[]).includes(category)?category:'all',when:(DATE_FILTERS as readonly string[]).includes(when)?when:'any',q: q.trim().slice(0,80),page:Number.isSafeInteger(page)&&page>0?Math.min(page,1000):1};
}
export function dateRange(when:string,now=new Date()){
 const local=new Date(now.getTime()+IST); const start=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())-IST;
 let from=start,to=start+DAY;
 if(when==='tomorrow'){from+=DAY;to+=DAY;}
 else if(when==='weekend'){const day=local.getUTCDay(); const offset=day===0?-1:(6-day);from+=offset*DAY;to=from+2*DAY;}
 else if(when!=='today') return {from:now.toISOString(),to:null};
 return {from:new Date(Math.max(from,now.getTime())).toISOString(),to:new Date(to).toISOString()};
}
export const uuidValid=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export function formatDate(value:string){return new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(value));}
export function formatBudget(p:Pick<Plan,'budget_min'|'budget_max'>){const money=(v:number)=>'₹'+v.toLocaleString('en-IN');return p.budget_max===0?'Free':p.budget_min===p.budget_max?money(p.budget_max):`${money(p.budget_min)}–${money(p.budget_max)}`;}
export function exploreHref(f:ReturnType<typeof filters>,page=f.page){return '/explore?'+new URLSearchParams({city:f.city,category:f.category,when:f.when,q:f.q,page:String(page)}).toString();}
