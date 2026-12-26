import Link from 'next/link';
import {type RequestRow,requestLabel} from '@/lib/safety';
import {ActionForm} from '@/components/account/ActionForm';
import {decideRequest} from '@/app/my-plans/actions';
import {SafetyControl} from './SafetyControl';

export function HostRequests({id,rows,error,capacity,paused=false}:{id:string;rows:RequestRow[];error:boolean;capacity:number;paused?:boolean}){
 const accepted=rows.filter(r=>r.state==='accepted').length,pending=rows.filter(r=>r.state==='pending').length;
 return <section className="request-section"><div className="results-heading"><div><h2>Join requests</h2><p>{pending} pending · {accepted+1}/{capacity} seats including you</p></div><div className="communication-links"><Link href={`/chat/${id}`} className="outline-button">Group chat</Link><Link href={`/my-plans/${id}`} className="outline-button">Safety mode</Link></div></div>
 {error?<p className="form-alert error">Could not load requests. Refresh before making decisions.</p>:rows.length===0?<div className="quiet-panel"><p>No requests yet. People can request to join once the plan is published.</p></div>:<div className="request-grid">{rows.map(r=><article className="request-card" key={r.request_id}><div className="request-person"><span className="host-initial">{r.display_name.slice(0,1).toUpperCase()}</span><div><h3>{r.display_name}</h3><p>{requestLabel(r.state)}</p></div></div>{r.introduction&&<p className="preview-description">{r.introduction}</p>}
 {r.state==='pending'&&<div className="request-decisions">{paused?<p className="field-note">Acceptance is paused.</p>:<ActionForm action={decideRequest} label="Accept"><input type="hidden" name="plan_id" value={id}/><input type="hidden" name="request_id" value={r.request_id}/><input type="hidden" name="decision" value="accept"/></ActionForm>}<details><summary>Reject request</summary><ActionForm action={decideRequest} secondary label="Reject permanently"><input type="hidden" name="plan_id" value={id}/><input type="hidden" name="request_id" value={r.request_id}/><input type="hidden" name="decision" value="reject"/><label className="cancel-check"><input name="confirm" value="yes" type="checkbox" required/> Confirm rejection</label></ActionForm></details></div>}
 {r.state==='accepted'&&<details><summary>End participation</summary><ActionForm action={decideRequest} label="Remove member" secondary><input type="hidden" name="plan_id" value={id}/><input type="hidden" name="request_id" value={r.request_id}/><input type="hidden" name="decision" value="remove"/><label className="cancel-check"><input name="confirm" value="yes" type="checkbox" required/> Confirm removal</label></ActionForm></details>}
 <SafetyControl planId={id} memberId={r.request_id} name={r.display_name}/>
 </article>)}</div>}
 </section>;
}
