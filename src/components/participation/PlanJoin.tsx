import Link from 'next/link';
import {type Participation,requestLabel,RULES} from '@/lib/safety';
import {ActionForm} from '@/components/account/ActionForm';
import {joinPlan,leavePlan} from '@/app/my-plans/actions';
import {SafetyControl} from './SafetyControl';

export function PlanJoin({id,capacity,participation,paused=false}:{id:string;capacity:number;participation:Participation;paused?:boolean}){
 const p=participation,remaining=Math.max(0,capacity-p.confirmed);
 return <div className="join-panel">
  <div className="group-meter"><div><strong>{p.confirmed}/{capacity}</strong><span> confirmed</span></div><span>{remaining} {remaining===1?'space':'spaces'} left</span></div>
  <div className="group-track" aria-label={`${p.confirmed} of ${capacity} seats confirmed`}>{Array.from({length:capacity},(_,i)=><span key={i} className={i<p.confirmed?'filled':''}/>)}</div>
  <p className="field-note">{p.ready?'Minimum group formed.':'A minimum of 3 people, including the host, is required. Do not meet as a pair.'}</p>
  {p.is_host?<><Link className="primary-button detail-manage" href={`/host/${id}`}>Manage requests</Link><Link href={`/my-plans/${id}`} className="outline-button">Safety mode</Link></>:p.request_state?<div className="join-state"><strong>{requestLabel(p.request_state)}</strong>{p.request_state==='accepted'&&<Link className="primary-button detail-manage" href={`/my-plans/${id}`}>Open meetup &amp; safety</Link>}{p.request_state==='pending'&&<p className="field-note">Your spot is not reserved until the host accepts.</p>}{['accepted','pending'].includes(p.request_state)&&<ActionForm action={leavePlan} secondary label="Withdraw / leave"><input name="plan_id" type="hidden" value={id}/><label className="cancel-check"><input name="confirm" type="checkbox" value="yes" required/> Confirm leaving</label></ActionForm>}</div>:remaining===0?<p className="form-alert">This group is full.</p>:paused?<p className="pilot-notice">New join requests are paused.</p>:<ActionForm action={joinPlan} label="Request to join" pendingLabel="Requesting…"><input name="plan_id" type="hidden" value={id}/><label className="account-field">Introduce yourself (optional)<textarea name="intro" rows={2} maxLength={240} placeholder="Say why you’d like to join."/></label><details className="meetup-rules" open><summary>Meetup rules</summary><ul>{RULES.map(rule=><li key={rule}>{rule}</li>)}</ul></details><label className="cancel-check"><input name="consent" type="checkbox" value="yes" required/> I have read and agree to the meetup rules.</label></ActionForm>}
  {!p.is_host&&<SafetyControl planId={id} name="host"/>}
 </div>;
}
