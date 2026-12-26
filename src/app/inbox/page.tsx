import Link from 'next/link';
import {requireProfile} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {type InboxItem} from '@/lib/communication';
import {InboxView} from '@/components/communication/InboxView';
export default async function InboxPage({searchParams}:{searchParams:Promise<{page?:string}>}){
 const {supabase,profile}=await requireProfile(),raw=Number((await searchParams).page),page=Number.isSafeInteger(raw)&&raw>0?Math.min(raw,400):1;
 const [r,c]=await Promise.all([supabase.rpc('noxu_inbox',{p_offset:(page-1)*30}),supabase.rpc('noxu_inbox_count')]);
 const rows=(r.data??[]) as InboxItem[];
 return <DiscoveryShell active="inbox" name={profile.display_name}><header className="host-heading"><h1>Notifications.</h1><p>Join requests, group updates and safety report status, all in one place.</p></header>{r.error||c.error?<p className="form-alert error">Could not load your inbox. Try again.</p>:<InboxView key={page} items={rows.slice(0,30)} total={typeof c.data==='number'?c.data:0}/>}
 {!r.error&&(page>1||rows.length>30)&&<div className="discovery-pagination">{page>1&&<Link href={`/inbox?page=${page-1}`}>Previous</Link>}{rows.length>30&&page<400&&<Link href={`/inbox?page=${page+1}`}>Next</Link>}</div>}</DiscoveryShell>;
}
