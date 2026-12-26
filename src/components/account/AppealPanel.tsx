import {ActionForm} from './ActionForm';
import {submitAppeal} from '@/app/beta/actions';
export type AppealState={id:string|null;state:'pending'|'restored'|'upheld'|'superseded'|null;created_at:string|null;decision_note:string|null;can_submit:boolean};
export function AppealPanel({appeal,restricted}:{appeal:AppealState|null;restricted:boolean}){
 if(!restricted&&!appeal?.id)return null;
 return <article className="account-panel">
 <h2>Account appeal</h2>
 {appeal?.id&&<><span className="host-status">{appeal.state==='pending'?'Awaiting review':appeal.state==='restored'?'Restriction lifted':appeal.state==='upheld'?'Restriction upheld':'Previous restriction changed'}</span>{appeal.decision_note&&<p>{appeal.decision_note}</p>}</>}
 {restricted&&appeal?.can_submit?<ActionForm action={submitAppeal} label="Request review"><label className="account-field">Tell us why the restriction should be reviewed<textarea name="details" rows={4} required minLength={10} maxLength={1000} placeholder="Explain the relevant facts. Do not include sensitive identity documents."/></label><p className="field-note">Only staff can see your appeal. One appeal per restriction. There is no guaranteed response time.</p></ActionForm>:restricted&&<p className="field-note">The restriction remains in place unless reviewed and lifted. Check here for the result. This is not an emergency service.</p>}
 </article>;
}
