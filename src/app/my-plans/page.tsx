import Link from 'next/link';
import {requireProfile} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {formatDate,PAGE_SIZE} from '@/lib/plans';
import {formatDuration} from '@/lib/hosting';
import {type MyRequest,requestLabel} from '@/lib/safety';

export default async function MyPlansPage({searchParams}:{searchParams:Promise<{page?:string}>}){
 const {supabase,profile}=await requireProfile(),raw=Number((await searchParams).page),page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,1000):1;
 const [{data,error},due]=await Promise.all([supabase.rpc('noxu_my_requests',{p_offset:(page-1)*PAGE_SIZE}),supabase.rpc('noxu_feedback_due')]);
 const feedbackDue=new Set((due.data??[]).map((r:{plan_id:string})=>r.plan_id));
 const rows=(data??[]) as MyRequest[],now=new Date();
 return <DiscoveryShell active="my-plans" name={profile.display_name}><section className="discover-intro"><div><h1>My plans.</h1><p>Track requests, meetup safety and post-meet feedback.</p></div><div className="communication-links"><Link href="/chat" className="outline-button">Messages</Link><Link href="/host" className="outline-button">Plans I host</Link></div></section>
 {error?<p className="form-alert error">Could not load your plans. Check the Day 8 migration.</p>:rows.length?<div className="host-list">{rows.slice(0,PAGE_SIZE).map(r=><article className="host-row" key={r.plan_id}><div className="host-row-content"><div className="host-row-top"><span className={`host-status ${r.state==='accepted'?'published':''}`}>{requestLabel(r.state,r.plan_status,r.starts_at)}</span><span>{r.city} · {r.category}</span></div><Link className="host-row-title" href={`/my-plans/${r.plan_id}`}>{r.title}</Link><p>{formatDate(r.starts_at)} · {formatDuration(r.duration_minutes)}</p>{new Date(r.starts_at).getTime()+r.duration_minutes*60000<=now.getTime()?<p>Meetup time ended{feedbackDue.has(r.plan_id)?' · Feedback available':''}</p>:r.state==='accepted'&&r.plan_status==='published'&&<p>{r.ready?'Minimum group formed':'Group not ready — do not meet as a pair'} · {r.confirmed||'—'}/{r.capacity} confirmed</p>}</div><Link href={`/my-plans/${r.plan_id}`} className="outline-button">{feedbackDue.has(r.plan_id)?'Leave feedback →':'View details →'}</Link></article>)}</div>:<div className="discovery-empty"><h3>No requests yet.</h3><p>Find an activity you enjoy and request to join its group.</p><Link href="/explore">Explore plans</Link></div>}
 {!error&&(page>1||rows.length>PAGE_SIZE)&&<div className="discovery-pagination">{page>1&&<Link href={`/my-plans?page=${page-1}`}>Previous</Link>}{rows.length>PAGE_SIZE&&page<1000&&<Link href={`/my-plans?page=${page+1}`}>Next</Link>}</div>}
 </DiscoveryShell>;
}
