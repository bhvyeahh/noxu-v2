import Link from 'next/link';
import {requireProfile} from '@/lib/session';
import {PLAN_COLUMNS,PAGE_SIZE,type Plan} from '@/lib/plans';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {PlanCard,SaveControl} from '@/components/discovery/PlanCard';
export default async function SavedPage({searchParams}:{searchParams:Promise<{page?:string}>}){
 const {supabase,user,profile}=await requireProfile();const raw=Number((await searchParams).page);const page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,1000):1;
 const {data,error,count}=await supabase.from('saved_plans').select('plan_id,saved_at',{count:'exact'}).eq('user_id',user.id).order('saved_at',{ascending:false}).order('plan_id').range((page-1)*PAGE_SIZE,page*PAGE_SIZE-1);
 const rows=data??[];const ids=rows.map(r=>r.plan_id);const result=ids.length?await supabase.from('plans').select(PLAN_COLUMNS).in('id',ids):{data:[],error:null};const lookup=new Map(((result.data??[]) as Plan[]).map(p=>[p.id,p]));
 return <DiscoveryShell active="saved" name={profile.display_name}><section className="discover-intro"><div><p className="eyebrow">KEEP IT FOR LATER</p><h1>Saved plans.</h1><p>All the things you might want to do.</p></div><Link className="plan-view" href="/explore">Explore plans</Link></section>{error||result.error?<div className="discovery-empty" role="alert"><h3>Couldn’t load saved plans.</h3><p>Refresh to try again.</p></div>:rows.length?<><div className="plan-grid">{rows.map(r=>{const p=lookup.get(r.plan_id);return p?<PlanCard key={p.id} plan={p} saved/>:<article className="discovery-empty" key={r.plan_id}><h3>Plan no longer available.</h3><p>It may have ended or been cancelled.</p><SaveControl id={r.plan_id} saved/></article>;})}</div><div className="discovery-pagination">{page>1&&<Link href={`/saved?page=${page-1}`}>Previous</Link>}{(count??0)>page*PAGE_SIZE&&page<1000&&<Link href={`/saved?page=${page+1}`}>Next</Link>}</div></>:<div className="discovery-empty"><h3>Nothing saved yet.</h3><p>Save a plan you like and it will appear here.</p><Link href="/explore">Explore plans</Link>{page>1&&<Link href="/saved">First page</Link>}</div>}</DiscoveryShell>;
}
