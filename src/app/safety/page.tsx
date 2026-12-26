import Link from 'next/link';
import {requireProfile,getBetaStatus} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {RULES,reportLabel} from '@/lib/safety';
import {formatDate} from '@/lib/plans';
import {ActionForm} from '@/components/account/ActionForm';
import {unblockMember} from '@/app/my-plans/actions';

type Block={id:string;display_name:string;created_at:string};
type Report={id:string;category:string;state:string;created_at:string};
export default async function SafetyPage({searchParams}:{searchParams:Promise<{updated?:string}>}){
 const {supabase,profile}=await requireProfile();const [b,r,beta]=await Promise.all([supabase.rpc('noxu_blocks'),supabase.rpc('noxu_my_reports'),getBetaStatus(supabase)]);
 const blocks=(b.data??[]) as Block[],reports=(r.data??[]) as Report[],updated=(await searchParams).updated;
 return <DiscoveryShell active="safety" name={profile.display_name}><header className="host-heading"><h1>Your safety.</h1><p>Stay in control of the people and plans you meet.</p></header>{updated==='1'&&<p className="form-alert success">Your safety settings have been updated.</p>}
 <div className="meetup-layout"><div className="meetup-stack"><article className="account-panel meetup-rules"><h2>Before you meet</h2><ul>{RULES.map(rule=><li key={rule}>{rule}</li>)}</ul><p>Share your plan with someone you trust. If anyone behaves aggressively or arrives intoxicated, leave and seek help. Never feel obligated to stay.</p><Link className="outline-button" href="/my-plans">Open my plans</Link></article>
 <article className="account-panel"><h2>Blocked members</h2>{b.error?<p className="form-alert error">Could not load blocked members.</p>:blocks.length?blocks.map(block=><div className="safety-row" key={block.id}><strong>{block.display_name}</strong><ActionForm action={unblockMember} label="Unblock" secondary><input name="block_id" type="hidden" value={block.id}/><label className="cancel-check"><input name="confirm" value="yes" type="checkbox" required/> Confirm unblock</label></ActionForm></div>):<p>No blocked members.</p>}</article>
 <article className="account-panel"><h2>Your confidential reports</h2>{r.error?<p className="form-alert error">Could not load your reports.</p>:reports.length?reports.map(rep=><div className="safety-row" key={rep.id}><div><strong>{reportLabel(rep.category)}</strong><p className="field-note">{formatDate(rep.created_at)}</p></div><span className="host-status">{rep.state==='open'?'Awaiting review':rep.state==='reviewing'?'In review':'Closed'}</span></div>):<p>No reports submitted. Report a person from a plan page or meetup record.</p>}<p className="field-note">Reports and explicitly reported or attached message evidence are retained privately for safety review, not publicly posted. Review is manual and not monitored around the clock.</p></article></div>
 <aside className="account-panel emergency-panel"><h2>Immediate danger?</h2><p>Move to a safe public place and contact venue staff. Call India’s emergency number if you need urgent assistance.</p><a className="emergency-button" href="tel:112">Call 112</a><p className="field-note">Noxu does not dispatch help or monitor your location.</p><Link className="outline-button" href="/beta">Account access</Link>{beta.is_admin&&<Link className="outline-button" href="/admin">Staff dashboard</Link>}</aside></div>
 </DiscoveryShell>;
}
