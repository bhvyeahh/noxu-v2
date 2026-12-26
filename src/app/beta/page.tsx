import Link from 'next/link';
import {requireProfile,getBetaStatus,getAvatar,getPilotStatus} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {RULES} from '@/lib/safety';
import {AppealPanel,type AppealState} from '@/components/account/AppealPanel';
import {AvatarPanel} from '@/components/account/AvatarPanel';
import {ActionForm} from '@/components/account/ActionForm';
import {claimInvite} from './invite-actions';
import {joinWaitlist,leaveWaitlist} from '@/app/profile/actions';

export default async function AccessPage(){
 const {supabase,user,profile}=await requireProfile();
 const [beta,pilot,appeal,entry]=await Promise.all([getBetaStatus(supabase),getPilotStatus(supabase),supabase.rpc('noxu_my_appeal').maybeSingle(),supabase.from('waitlist').select('user_id').eq('user_id',user.id).maybeSingle()]);
 const photoNeeded=!beta.photo_present,needsInvite=pilot.invite_only&&!pilot.admitted,restricted=beta.state==='restricted',deleting=pilot.deletion_pending,approved=beta.state==='approved';
 const avatar=photoNeeded&&!restricted&&!deleting?await getAvatar(supabase,user.id):null;
 const title=deleting?'Deletion requested.':restricted?'Access restricted.':approved?'You’re ready.':photoNeeded?'Add your photo.':'Your invitation.';
 const detail=deleting?'New participation is disabled while your deletion request is active. Your account and privacy options remain available.':restricted?'Participation is restricted. Your history, reports and block settings remain available. You can request a confidential review.':approved?'Explore small group plans, host an activity or open your existing groups.':photoNeeded?'Add a genuine profile photo to continue. No manual photo approval.':'Noxu is running a small invite-only pilot. Enter your personal invitation to join automatically.';
 return <DiscoveryShell name={profile.display_name} active="profile"><section className="host-banner"><div><p className="host-kicker">Account access</p><h1>{title}</h1><p>{detail}</p></div>{approved&&<Link className="primary-button" href="/explore">Explore plans</Link>}{deleting&&<Link className="outline-button" href="/account/privacy">Manage request</Link>}</section>
 {pilot.activity_paused&&<p className="pilot-notice" role="status">New publishing and joining are temporarily paused. Existing plans and safety controls remain available.</p>}
 <div className="beta-grid"><article className="account-panel"><h2>Account checklist</h2><ul className="beta-checklist"><li><strong>Email confirmed</strong><span>Complete</span></li><li><strong>Adult profile</strong><span>Complete</span></li><li><strong>Profile photo</strong><span>{photoNeeded?'Required':'Uploaded'}</span></li>{pilot.invite_only&&<li><strong>Pilot invitation</strong><span>{needsInvite?'Required':'Admitted'}</span></li>}<li><strong>Participation</strong><span>{approved?'Unlocked':deleting?'Deletion pending':restricted?'Restricted':'Not yet unlocked'}</span></li></ul><p className="field-note">Email confirmation and a photo are account checks, not identity verification or a safety guarantee.</p>{photoNeeded&&!restricted&&!deleting&&<AvatarPanel avatar={avatar} name={profile.display_name} continueExplore/>}
 {beta.is_admin&&<Link className="outline-button" href="/admin">Open staff dashboard</Link>}<p><Link className="inline-link" href="/account/privacy">Privacy &amp; account data</Link></p></article>
 {needsInvite&&!photoNeeded&&!restricted&&!deleting&&<article className="account-panel"><h2>Enter your invitation</h2><p className="field-note">Each code works once and expires after seven days.</p><ActionForm action={claimInvite} label="Join the pilot"><label className="account-field">Invitation code<input name="code" autoComplete="off" spellCheck={false} required maxLength={35} placeholder="nx-…"/></label><label className="cancel-check"><input type="checkbox" name="ack" value="yes" required/><span>I agree to the <Link className="inline-link" href="/terms" target="_blank">beta rules</Link> and have read the <Link className="inline-link" href="/privacy" target="_blank">privacy notice</Link>.</span></label></ActionForm><div className="pilot-wait"><p>No invitation yet?</p>{entry.error?<p className="field-note">Could not load your waitlist preference.</p>:entry.data?<ActionForm action={leaveWaitlist} label="Leave early-access list" secondary/>:<ActionForm action={joinWaitlist} label="Join early-access list" secondary/>}</div></article>}
 <AppealPanel appeal={appeal.data as AppealState|null} restricted={restricted}/><article className="account-panel meetup-rules"><h2>Meetup rules</h2><ul>{RULES.map(rule=><li key={rule}>{rule}</li>)}</ul><Link href="/safety" className="inline-link">Safety information</Link></article></div>
 </DiscoveryShell>;
}
