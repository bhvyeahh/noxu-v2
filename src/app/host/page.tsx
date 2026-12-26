import Link from 'next/link';
import {getBetaStatus,requireProfile} from '@/lib/session';
import {HOST_TABS,tabValue,hostLabel,canEdit,formatDuration,type HostedPlan,type HostTab} from '@/lib/hosting';
import {formatDate,formatBudget,PAGE_SIZE} from '@/lib/plans';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';

const labels:Record<HostTab,string>={all:'All plans',upcoming:'Upcoming',drafts:'Drafts',past:'Past',cancelled:'Cancelled'};
export default async function HostingPage({searchParams}:{searchParams:Promise<{tab?:string;page?:string}>}){
  const {supabase,profile}=await requireProfile();const beta=await getBetaStatus(supabase);
  const query=await searchParams,tab=tabValue(query.tab),raw=Number(query.page);
  const page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,1000):1;
  const {data,error}=await supabase.rpc('noxu_host_list',{p_tab:tab,p_offset:(page-1)*PAGE_SIZE});
  const rows=(data??[]) as HostedPlan[],plans=rows.slice(0,PAGE_SIZE),now=new Date();
  const href=(next:number)=>`/host?tab=${tab}&page=${next}`;
  return <DiscoveryShell name={profile.display_name} active="host">
    <section className="host-banner"><div><p className="host-kicker">Hosting</p><h1>Good plans start<br/>with <span>you.</span></h1><p>Manage your meetups, drafts and upcoming plans.</p></div><Link className="primary-button" href={beta.state==='approved'?'/host/new':'/beta'}>Create a plan <span aria-hidden="true">+</span></Link></section>
    {beta.state!=='approved'&&<p className="form-alert error">Complete the account eligibility checks to publish or accept requests. You can still cancel your existing plans.</p>}
    <nav className="host-tabs" aria-label="Filter hosted plans">{HOST_TABS.map(t=><Link key={t} href={`/host?tab=${t}`} aria-current={t===tab?'page':undefined}>{labels[t]}</Link>)}</nav>
    {error?<div className="discovery-empty" role="alert"><h3>Hosting is unavailable.</h3><p>Run the Day 6 migration in Supabase, then refresh.</p><Link href={href(page)}>Try again</Link></div>:plans.length?<div className="host-list">{plans.map(p=><article key={p.id} className="host-row"><div className="host-row-content"><div className="host-row-top"><span className={`host-status ${p.status}`}>{hostLabel(p,now)}</span><span>{p.category} · {p.city}</span></div><Link className="host-row-title" href={`/host/${p.id}`}>{p.title}</Link><p>{formatDate(p.starts_at)} · {formatDuration(p.duration_minutes)} · {p.locality}</p><p>{formatBudget(p)} / person · Up to {p.capacity} people</p></div><div className="host-row-actions">{p.status==='published'&&new Date(p.starts_at)>now&&<Link className="text-link" href={`/explore/${p.id}`}>Public page</Link>}<Link className="outline-button" href={`/host/${p.id}`}>{canEdit(p,now)?'Manage':'View details'} <span aria-hidden="true">→</span></Link></div></article>)}</div>:<div className="discovery-empty"><h3>{tab==='all'?'Nothing hosted yet.':`No ${labels[tab].toLowerCase()}.`}</h3><p>{tab==='all'?'Start with something simple: coffee, a game or an evening walk.':'Plans appear here as their status changes.'}</p><Link href={tab==='all'?'/host/new':'/host'}>{tab==='all'?'Create your first plan':'View all plans'}</Link></div>}
    {!error&&(page>1||rows.length>PAGE_SIZE)&&<div className="discovery-pagination">{page>1&&<Link href={href(page-1)}>Previous</Link>}{rows.length>PAGE_SIZE&&page<1000&&<Link href={href(page+1)}>Next</Link>}</div>}
  </DiscoveryShell>;
}
