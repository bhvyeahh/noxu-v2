'use client';
import {useActionState,useState} from 'react';
import {type ActionState} from '@/lib/account';
import {REPORT_CATEGORIES} from '@/lib/safety';
import {safetyAction} from '@/app/my-plans/actions';
import {ActionForm} from '@/components/account/ActionForm';

const initial:ActionState={};
export function SafetyControl({planId,memberId,name}:{planId:string;memberId?:string;name:string}){
 const [state,submit,pending]=useActionState(safetyAction,initial);
 const [details,setDetails]=useState('');
 return <details className="safety-controls"><summary>Report or block {name}</summary>
  <p className="field-note">Reports go to beta staff, not the other member. Blocking prevents future shared plans and may end existing participation.</p>
  <form action={submit} className="account-form">
   <input type="hidden" name="plan_id" value={planId}/><input type="hidden" name="member_id" value={memberId??''}/><input type="hidden" name="intent" value="report"/>
   <label className="account-field">Concern<select name="category" required defaultValue=""><option value="" disabled>Select a reason</option>{REPORT_CATEGORIES.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label>
   <label className="account-field">What happened?<textarea value={details} onChange={e=>setDetails(e.target.value)} name="details" required minLength={5} maxLength={1500} rows={3} placeholder="Describe the behavior or safety concern. Avoid unnecessary personal information."/></label>
   <label className="cancel-check"><input name="chat_evidence" type="checkbox" value="yes"/> Include up to 10 recent messages from this member that I could see, if still retained.</label>
   <label className="cancel-check"><input name="also_block" type="checkbox" value="yes" defaultChecked/> Also block this member and leave shared plans if needed.</label>
   {state.error&&<p className="form-alert error" role="alert">{state.error}</p>}{state.success&&<p className="form-alert success" role="status">{state.success}</p>}
   <button type="submit" className="account-secondary" disabled={pending}>{pending?'Submitting…':'Submit confidential report'}</button>
  </form>
  <ActionForm action={safetyAction} label="Block without reporting" secondary className="block-form"><input type="hidden" name="plan_id" value={planId}/><input type="hidden" name="member_id" value={memberId??''}/><input type="hidden" name="intent" value="block"/><label className="cancel-check"><input type="checkbox" name="confirm" value="yes" required/> Confirm block</label></ActionForm>
 </details>;
}
