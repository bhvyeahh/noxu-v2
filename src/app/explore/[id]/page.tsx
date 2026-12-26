import {PauseNotice} from '@/components/launch/PauseNotice';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireBeta,getPilotStatus} from '@/lib/session';
import {PLAN_COLUMNS,uuidValid,formatDate,formatBudget,type Plan} from '@/lib/plans';
import {formatDuration} from '@/lib/hosting';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {SaveControl} from '@/components/discovery/PlanCard';
import {PlanJoin} from '@/components/participation/PlanJoin';
import {ActionForm} from '@/components/account/ActionForm';
import {reportVenue} from '@/app/explore/venue-actions';
import {HostTrust,type TrustSummary} from '@/components/participation/HostTrust';
import {mapUrl} from '@/lib/venues';
import type {Participation} from '@/lib/safety';

export default async function PlanPage({params}:{params:Promise<{id:string}>}){
 const {supabase,user,profile}=await requireBeta();const {id}=await params;if(!uuidValid(id))notFound();
 const {data,error}=await supabase.from('plans').select(PLAN_COLUMNS).eq('id',id).maybeSingle();
 if(error)throw new Error('Could not load this plan.');if(!data)notFound();const p=data as Plan;
 const [bookmark,hostResult,joined,source,trust]=await Promise.all([supabase.from('saved_plans').select('plan_id').eq('user_id',user.id).eq('plan_id',id).maybeSingle(),supabase.rpc('noxu_plan_host',{p_id:id}).maybeSingle(),supabase.rpc('noxu_plan_participation',{p_id:id}).maybeSingle(),supabase.rpc('noxu_plan_venue_source',{p_id:id}),supabase.rpc('noxu_host_trust',{p_id:id}).maybeSingle()]);
 if(joined.error||hostResult.error)throw new Error('Could not load joining status.');if(!joined.data||!hostResult.data)notFound();
 const host=hostResult.data as {display_name:string;is_host:boolean},participation=joined.data as Participation;
 const pilot=await getPilotStatus(supabase);
 return <DiscoveryShell active="explore" name={profile.display_name}><PauseNotice paused={pilot.activity_paused}/><Link className="detail-back" href="/explore">← Back to Explore</Link><div className="detail-layout"><article className="detail-main"><p className="eyebrow">{p.category} / {p.city}</p><h1>{p.title}</h1><p className="detail-date">{formatDate(p.starts_at)} · IST · {formatDuration(p.duration_minutes)}</p><div className="public-host"><span className="host-initial" aria-hidden="true">{host.display_name.slice(0,1).toUpperCase()}</span><div><small>Hosted by</small><strong>{host.display_name}{host.is_host?' (you)':''}</strong></div></div><HostTrust trust={trust.error?null:trust.data as TrustSummary|null}/><div className="detail-description"><h2>About this plan</h2><p>{p.description}</p></div><div className="quiet-panel venue-summary"><h3>{participation.venue_name}</h3><p>{participation.venue_address} · {p.locality}, {p.city}</p><p className="field-note">{source.data==='legacy_reviewed'?'Previously listed by staff.':'Host-provided public place.'} Check current hours and suitability before joining. No personal location is shared.</p><a className="inline-link" href={mapUrl(participation.venue_name,participation.venue_address,p.city)} target="_blank" rel="noopener noreferrer">View public place on map ↗</a><p className="field-note">Place data may include <a href="https://www.geoapify.com/">Geoapify</a> / <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p>{!host.is_host&&<details className="venue-incident"><summary>Report unsafe or incorrect venue</summary><ActionForm action={reportVenue} label="Send private report" secondary><input type="hidden" name="plan_id" value={id}/><label className="account-field">What is the concern?<textarea name="details" rows={3} minLength={5} maxLength={1500} required/></label></ActionForm></details>}</div><Link className="inline-link" href="/safety">Meetup safety and emergency help</Link></article><aside className="detail-side"><h2>Group details</h2><dl><dt>Estimated cost per person</dt><dd>{formatBudget(p)}</dd><dt>Group limit</dt><dd>{p.capacity} people including host</dd></dl><PlanJoin paused={pilot.activity_paused} id={id} capacity={p.capacity} participation={participation}/>{!host.is_host&&!bookmark.error&&<SaveControl id={id} saved={Boolean(bookmark.data)}/>}</aside></div></DiscoveryShell>;
}
