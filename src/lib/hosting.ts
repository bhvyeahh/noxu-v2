import { CITIES, INTERESTS, textValue } from './account';
import { uuidValid, type Plan } from './plans';

export const HOST_TABS = ['all','upcoming','drafts','past','cancelled'] as const;
export type HostTab = typeof HOST_TABS[number];
export type HostStatus = 'draft'|'published'|'cancelled';
export type HostedPlan = Plan & { duration_minutes:number; status:HostStatus; revision:number };
export type HostDetail = HostedPlan & { venue:string };
export type PlanFields = {
  title:string; description:string; category:string; city:string; locality:string;
  date:string; time:string; duration_minutes:string; budget_min:string; budget_max:string; capacity:string; venue:string;
};
export type HostState = {error?:string};
export const INITIAL_HOST_STATE:HostState = {};

const IST = 19_800_000;
const DAY = 86_400_000;
export function istFields(instant: string|Date) {
  const local=new Date((typeof instant==='string'?new Date(instant):instant).getTime()+IST).toISOString();
  return { date:local.slice(0,10),time:local.slice(11,16) };
}
export function parseIst(date:string,time:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))return null;
  const candidate=new Date(`${date}T${time}:00+05:30`);
  if(!Number.isFinite(candidate.getTime()))return null;
  const roundTrip=istFields(candidate);
  return roundTrip.date===date&&roundTrip.time===time?candidate:null;
}
export function dateBounds(now=new Date()) {
  return { min:istFields(now).date,max:istFields(new Date(now.getTime()+90*DAY)).date };
}
export function defaultFields(city:string, now=new Date()):PlanFields {
  return {title:'',description:'',category:'',city,locality:'',...istFields(new Date(now.getTime()+DAY)),time:'17:00',duration_minutes:'90',budget_min:'0',budget_max:'0',capacity:'4',venue:''};
}
export function fieldsFromPlan(p:HostDetail):PlanFields {
  return {title:p.title,description:p.description,category:p.category,city:p.city,locality:p.locality,...istFields(p.starts_at),duration_minutes:String(p.duration_minutes),budget_min:String(p.budget_min),budget_max:String(p.budget_max),capacity:String(p.capacity),venue:p.venue};
}
function integer(s:string,min:number,max:number) {
  if(!/^\d{1,10}$/.test(s))return null;
  const n=Number(s);return Number.isInteger(n)&&n>=min&&n<=max?n:null;
}
export function readHostPlan(form:FormData,now=new Date()) {
  const id=textValue(form,'plan_id');
  const revision=id?integer(textValue(form,'revision'),1,2147483647):null;
  if(id&&(!uuidValid(id)||revision===null))return {error:'Invalid plan. Reopen it from Hosting.'} as const;
  const intent=textValue(form,'intent');
  if(intent!=='draft'&&intent!=='publish')return {error:'Choose Save draft or Publish.'} as const;
  const publish=intent==='publish';
  const title=textValue(form,'title'),description=textValue(form,'description'),category=textValue(form,'category'),city=textValue(form,'city'),locality=textValue(form,'locality'),venue=textValue(form,'venue');
  if(title.length<3||title.length>100)return {error:'Give your plan a title between 3 and 100 characters.'} as const;
  if(description.length<1||description.length>2000)return {error:'Describe the plan in 1–2,000 characters.'} as const;
  if(!(INTERESTS as readonly string[]).includes(category))return {error:'Choose an activity.'} as const;
  if(!(CITIES as readonly string[]).includes(city))return {error:'Choose a Tri-City location.'} as const;
  if(locality.length<2||locality.length>100)return {error:'Enter a general locality between 2 and 100 characters.'} as const;
  if(venue.length>300||(publish&&venue.length<2))return {error:'Add a public meeting venue (2–300 characters) before publishing.'} as const;
  const start=parseIst(textValue(form,'date'),textValue(form,'time'));
  if(!start||start.getTime()<=now.getTime()||start.getTime()>now.getTime()+90*DAY)return {error:'Choose a future date and time within the next 90 days (IST).'} as const;
  const duration_minutes=integer(textValue(form,'duration_minutes'),15,720),capacity=integer(textValue(form,'capacity'),2,30);
  const budget_min=integer(textValue(form,'budget_min'),0,100000),budget_max=integer(textValue(form,'budget_max'),0,100000);
  if(duration_minutes===null)return {error:'Duration must be between 15 and 720 minutes.'} as const;
  if(capacity===null)return {error:'Group size must be 2–30, including you.'} as const;
  if(budget_min===null||budget_max===null||budget_max<budget_min)return {error:'Enter a valid estimated cost range from ₹0 to ₹1,00,000 per person.'} as const;
  return {data:{id:id||null,revision,publish,payload:{title,description,category,city,locality,venue,starts_at:start.toISOString(),duration_minutes,budget_min,budget_max,capacity}}} as const;
}
export function tabValue(value:unknown):HostTab {
  return typeof value==='string'&&(HOST_TABS as readonly string[]).includes(value)?value as HostTab:'all';
}
export function hostLabel(p:Pick<HostedPlan,'status'|'starts_at'>,now=new Date()) {
  return p.status==='cancelled'?'Cancelled':p.status==='draft'?'Draft':new Date(p.starts_at)<=now?'Started / past':'Published';
}
export function canEdit(p:Pick<HostedPlan,'status'|'starts_at'>,now=new Date()) {
  return p.status==='draft'||(p.status==='published'&&new Date(p.starts_at)>now);
}
export function formatDuration(minutes:number) {
  const h=Math.floor(minutes/60),m=minutes%60;
  return [h?`${h}h`:'',m?`${m}m`:''].filter(Boolean).join(' ');
}
