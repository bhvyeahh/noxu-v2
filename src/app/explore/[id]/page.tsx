import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireProfile} from '@/lib/session';
import {PLAN_COLUMNS,uuidValid,formatDate,formatBudget,type Plan} from '@/lib/plans';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {SaveControl} from '@/components/discovery/PlanCard';
export default async function PlanPage({params}:{params:Promise<{id:string}>}){
 const {supabase,user,profile}=await requireProfile();const {id}=await params;if(!uuidValid(id))notFound();
 const {data,error}=await supabase.from('plans').select(PLAN_COLUMNS).eq('id',id).maybeSingle();
 if(error)throw new Error('Could not load this plan.');if(!data)notFound();const p=data as Plan;
 const {data:saved,error:saveError}=await supabase.from('saved_plans').select('plan_id').eq('user_id',user.id).eq('plan_id',id).maybeSingle();
 return <DiscoveryShell active="explore" name={profile.display_name}><Link className="detail-back" href="/explore">← Back to Explore</Link><div className="detail-layout"><article className="detail-main"><p className="eyebrow">{p.category} / {p.city}</p><h1>{p.title}</h1><p className="detail-date">{formatDate(p.starts_at)} · IST</p><div className="detail-description"><h2>About this plan</h2><p>{p.description}</p></div><div className="quiet-panel"><h3>Location privacy</h3><p>Only the general locality is shown here. Please do not share private addresses in plan descriptions.</p></div></article><aside className="detail-side"><h2>Plan details</h2><dl><dt>Area</dt><dd>{p.locality}, {p.city}</dd><dt>Estimated cost per person</dt><dd>{formatBudget(p)}</dd><dt>Maximum group size</dt><dd>{p.capacity} people</dd></dl>{saveError?<p className="form-alert error">Could not load saved status.</p>:<SaveControl id={id} saved={Boolean(saved)}/>}<p className="field-note">Joining and host approval will be available in a later development stage. Saving does not reserve a spot.</p></aside></div></DiscoveryShell>;
}
