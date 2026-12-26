import {PauseNotice} from '@/components/launch/PauseNotice';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getBetaStatus,requireProfile,getPilotStatus} from '@/lib/session';
import {canEdit,dateBounds,fieldsFromPlan,formatDuration,hostLabel,type HostDetail} from '@/lib/hosting';
import {formatBudget,formatDate,uuidValid} from '@/lib/plans';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {HostForm} from '@/components/hosting/HostForm';
import {ActionForm} from '@/components/account/ActionForm';
import {cancelHostedPlan} from '@/app/host/actions';
import {HostRequests} from '@/components/participation/HostRequests';
import type {PublicVenue} from '@/lib/venues';
import type {RequestRow} from '@/lib/safety';

export default async function ManagePlanPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{notice?:string}>}){
 const {supabase,profile}=await requireProfile();const {id}=await params;if(!uuidValid(id))notFound();
 const [result,beta,venueResult,requests]=await Promise.all([supabase.rpc('noxu_host_get',{p_id:id}).maybeSingle(),getBetaStatus(supabase),supabase.rpc('noxu_host_venue_details',{p_id:id}).maybeSingle(),supabase.rpc('noxu_host_requests',{p_id:id})]);
 if(result.error)throw new Error('Could not load the hosted plan.');if(!result.data)notFound();
 const plan=result.data as HostDetail,rows=(requests.data??[]) as RequestRow[],now=new Date(),notice=(await searchParams).notice;
 const locked=rows.some(r=>r.state==='pending'||r.state==='accepted');
 const editable=canEdit(plan,now)&&!locked&&beta.state==='approved'&&!requests.error&&!venueResult.error;
 const cancellable=plan.status==='draft'||(plan.status==='published'&&new Date(plan.starts_at).getTime()+plan.duration_minutes*60000+7200000>now.getTime());
 const pilot=await getPilotStatus(supabase);
 return <DiscoveryShell name={profile.display_name} active="host"><PauseNotice paused={pilot.activity_paused}/><Link className="detail-back" href="/host">← Hosting</Link><header className="host-heading"><div className="host-manage-top"><span className={`host-status ${plan.status}`}>{hostLabel(plan,now)}</span>{plan.status==='published'&&<Link href={`/explore/${id}`} className="text-link">View discovery page →</Link>}</div><h1>{plan.title}</h1><p>{editable?'Manage your plan details.':locked?'Details are locked while requests are active. Cancel and recreate if the agreed plan must change.':'Plan record and safety controls.'}</p></header>
 {notice==='draft'&&<p className="form-alert success">Draft saved.</p>}{notice==='published'&&<p className="form-alert success">Plan published for eligible beta members.</p>}{notice==='cancelled'&&<p className="form-alert success">Plan cancelled. All active requests have ended.</p>}
 {plan.status==='published'&&<HostRequests paused={pilot.activity_paused} id={id} rows={rows} error={Boolean(requests.error)} capacity={plan.capacity}/>}
 {editable?<HostForm paused={pilot.activity_paused} key={plan.revision} initial={fieldsFromPlan(plan)} plan={plan} bounds={dateBounds(now)} initialVenue={venueResult.data as PublicVenue|null}/>:<article className="host-readonly"><h2>Plan record</h2><p className="preview-description">{plan.description}</p><dl><div><dt>Date &amp; time</dt><dd>{formatDate(plan.starts_at)} · {formatDuration(plan.duration_minutes)}</dd></div><div><dt>Area</dt><dd>{plan.locality}, {plan.city}</dd></div><div><dt>Estimated cost</dt><dd>{formatBudget(plan)} / person</dd></div><div><dt>Group limit</dt><dd>{plan.capacity} people</dd></div></dl></article>}
 {cancellable&&<section className="cancel-panel"><div><h2>{plan.status==='draft'?'Discard draft':'Cancel plan'}</h2><p>End the plan and all active requests. This cannot be undone.</p></div><details><summary>Cancel this plan</summary><ActionForm action={cancelHostedPlan} label="Confirm cancellation" secondary><input type="hidden" name="plan_id" value={id}/><input type="hidden" name="revision" value={plan.revision}/><label className="cancel-check"><input type="checkbox" name="confirm" value="yes" required/> Confirm cancellation</label></ActionForm></details></section>}
 </DiscoveryShell>;
}
