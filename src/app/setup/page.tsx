import Link from 'next/link';
import {notFound} from 'next/navigation';
import {supabaseConfig} from '@/lib/supabase/config';
export const dynamic='force-dynamic';
const migrations=[['1','supabase/day1-health.sql'],['3','supabase/migrations/20261216_day3.sql'],['4','supabase/migrations/20261216_day4.sql'],['5','supabase/migrations/20261225_day5.sql'],['6','supabase/migrations/20261225_day6.sql'],['7','supabase/migrations/20261225_day7.sql'],['8','supabase/migrations/20261225_day8.sql'],['9','supabase/migrations/20261226_day9.sql'],['10','supabase/migrations/20261227_day10.sql']];
async function checkConnection(){
 try{
  const {url,key}=supabaseConfig();
  const results=await Promise.all(migrations.map(async ([day])=>{try{const response=await fetch(new URL('/rest/v1/rpc/noxu_day'+day+'_health',url),{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(7000)});return response.ok&&await response.json()==='noxu-day'+day+'-ok';}catch{return false;}}));
  const missing=results.indexOf(false);
  if(missing===0)return {ok:false,title:'Connection not verified',detail:'Check the project URL, publishable key and Day 1 health SQL.'};
  if(missing>=0)return {ok:false,title:'Supabase connected · Day '+migrations[missing][0]+' migration pending',detail:'Run '+migrations[missing][1]+'.'};
  return {ok:true,title:'Supabase connected · Day 10 migration detected',detail:'All migration health markers respond. This is not a live security or launch acceptance test.'};
 }catch{return {ok:false,title:'Configuration needed',detail:'Use the hosted project URL and publishable key in .env.local, then restart.'};}
}
export default async function SetupPage(){
 if(process.env.NODE_ENV!=='development')notFound();const result=await checkConnection();
 return <main className="setup"><Link className="wordmark" href="/">noxu<span>.</span></Link><h1>Development setup.</h1><p>Day 1–10 connectivity check. Available only in development.</p><div className={'status '+(result.ok?'ok':'error')} role="status"><strong>{result.title}</strong><p>{result.detail}</p></div><h2>Installation order</h2><ol>{migrations.map(([day,file])=><li key={day}>Day {day}: <code>{file}</code></li>)}</ol><p>For an existing Day 9 database, apply only Day 10. Do not rerun older migrations. Configure Auth and staff access using the install guides.</p><Link href="/">Back to Noxu</Link></main>;
}
