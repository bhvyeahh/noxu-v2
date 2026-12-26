import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireProfile} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {formatDate,uuidValid} from '@/lib/plans';
import {formatDuration} from '@/lib/hosting';
import {checkinWindow,requestLabel,type Meetup,type MyRequest,type SafetyTarget} from '@/lib/safety';
import {ActionForm} from '@/components/account/ActionForm';
import {checkIn,leavePlan} from '@/app/my-plans/actions';
import {SafetyControl} from '@/components/participation/SafetyControl';
import {FeedbackPanel} from '@/components/participation/FeedbackPanel';
import {SharePlan} from '@/components/participation/SharePlan';

export default async function MeetupPage({params}:{params:Promise<{id:string}>}){
 const {supabase,profile}=await requireProfile(),{id}=await params;if(!uuidValid(id))notFound();
 const [m,r,t,f]=await Promise.all([supabase.rpc('noxu_meetup',{p_id:id}).maybeSingle(),supabase.rpc('noxu_my_request',{p_id:id}).maybeSingle(),supabase.rpc('noxu_safety_targets',{p_id:id}),supabase.rpc('noxu_feedback_state',{p_id:id})]);
 if(m.error||r.error||t.error)throw new Error('Could not load your meetup.');
 const meetup=m.data as Meetup|null,request=r.data as MyRequest|null,targets=(t.data??[]) as SafetyTarget[];
 if(!meetup&&!request)notFound();
 const title=meetup?.title??request!.title,start=meetup?.starts_at??request!.starts_at,duration=meetup?.duration_minutes??request!.duration_minutes;
 const now=new Date(),end=new Date(new Date(start).getTime()+duration*60000);
 const ready=Boolean(meetup?.ready&&meetup.venue_name&&meetup.status==='published'&&now<end);
 const inWindow=Boolean(meetup&&meetup.venue_name&&meetup.status==='published'&&checkinWindow(meetup,now));
 const message=meetup&&ready?`My Noxu group plan: ${title}\nVenue: ${meetup.venue_name}, ${meetup.venue_address}\nStarts: ${formatDate(start)} IST\nExpected end: ${formatDate(end.toISOString())} IST\nHost: ${meetup.host_name}\nConfirmed group size: ${meetup.confirmed}\nPlease check in with me directly. Noxu does not send automatic alerts.`:null;
 return <DiscoveryShell name={profile.display_name} active="my-plans"><Link className="detail-back" href={meetup?.is_host?'/host':'/my-plans'}>← Back to plans</Link><header className="host-heading"><p className="eyebrow">Meetup safety</p><h1>{title}</h1><p>{formatDate(start)} · IST · {formatDuration(duration)}</p></header>
 <div className="meetup-layout"><div className="meetup-stack"><article className="account-panel"><h2>{meetup?.is_host?'You’re hosting':request?requestLabel(request.state,request.plan_status,start):'Meetup'}</h2>
 {meetup&&meetup.status==='published'&&meetup.venue_name?<><div className={`readiness ${ready?'ready':''}`}><strong>{ready?'Minimum group formed':now>=end?'Meetup time has ended':'Group not ready'}</strong><p>{meetup.confirmed}/{meetup.capacity} confirmed. {ready?'Stay at the agreed public venue.':now>=end?'Use the report controls if a concern occurred.':'Do not meet as a pair. Wait until at least three approved people are confirmed.'}</p></div><h3>{meetup.venue_name}</h3><p>{meetup.venue_address}</p>{message&&<SharePlan message={message}/>}<Link href={`/chat/${id}`} className="primary-button">Open group chat</Link></>:<p className="field-note">This record is not an active meetup. Venue and participant access are limited.</p>}
 {request&&['pending','accepted'].includes(request.state)&&<ActionForm action={leavePlan} label="Leave this plan" secondary><input name="plan_id" type="hidden" value={id}/><label className="cancel-check"><input name="confirm" type="checkbox" value="yes" required/> Confirm leaving without penalty</label></ActionForm>}
 {meetup?.is_host&&<Link className="outline-button" href={`/host/${id}`}>Manage or cancel plan</Link>}
 </article>
 {meetup&&<article className="account-panel"><h2>Check-in</h2><p className="field-note">Optional self-recorded status, not GPS. No staff or contact is automatically alerted.</p><p>Current: <strong>{meetup.check_in==='arrived'?'Arrived':meetup.check_in==='left'?'Left / safe':'Not checked in'}</strong></p>{inWindow?<div className="request-decisions">{meetup.ready&&now<=end&&meetup.check_in!=='arrived'&&<ActionForm action={checkIn} label="I’ve arrived"><input type="hidden" name="plan_id" value={id}/><input type="hidden" name="state" value="arrived"/></ActionForm>}<ActionForm action={checkIn} label="I’ve left / I’m safe" secondary><input type="hidden" name="plan_id" value={id}/><input type="hidden" name="state" value="left"/></ActionForm></div>:<p className="field-note">Arrival opens 30 minutes before the meeting and closes at its expected end. Checkout stays open for two hours.</p>}</article>}
 {!f.error&&<FeedbackPanel id={id} state={typeof f.data==='string'?f.data:'unavailable'}/>}
 <article className="account-panel"><h2>Report or block</h2>{!meetup?.is_host&&request&&<SafetyControl planId={id} name="host"/>}{targets.length>0&&targets.map(person=><SafetyControl key={person.request_id} planId={id} memberId={person.request_id} name={person.display_name}/>)}{!request&&!targets.length&&<p className="field-note">No participants to report.</p>}</article></div>
 <aside className="account-panel emergency-panel"><h2>Need help now?</h2><p>If you feel unsafe, leave, seek venue staff or a trusted person. In immediate danger call India’s emergency number.</p><a href="tel:112" className="emergency-button">Call 112</a><p className="field-note">Noxu is not an emergency response service. Reports are reviewed by staff when available.</p><Link href="/safety" className="inline-link">Safety guidance</Link></aside></div>
 </DiscoveryShell>;
}
