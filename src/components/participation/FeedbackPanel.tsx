import {ActionForm} from '@/components/account/ActionForm';
import {submitFeedback} from '@/app/my-plans/feedback-actions';

const questions=[['comfortable','Did you feel comfortable at the meetup?'],['boundaries','Were your personal boundaries respected?'],['again','Would you meet this group again?']] as const;
export function FeedbackPanel({id,state}:{id:string;state:string}){
 if(state==='submitted')return <article className="account-panel trust-panel"><p className="eyebrow">After the meetup</p><h2>Thanks for your feedback.</h2><p>Your individual answers stay private. If something unsafe happened, you can still use Report or block below.</p></article>;
 if(state!=='eligible')return null;
 return <article className="account-panel trust-panel">
  <p className="eyebrow">After the meetup</p><h2>How was it?</h2><p>Help make the next meetup better. Your individual answers are never shown to the host.</p>
  <ActionForm action={submitFeedback} label="Submit private feedback">
   <input type="hidden" name="plan_id" value={id}/>
   <fieldset className="feedback-rating"><legend>Rate your experience with the host</legend><div className="rating-options">{[1,2,3,4,5].map(n=><label key={n}><input name="stars" type="radio" value={n} required aria-label={n+' out of 5'}/><span>{n}</span></label>)}</div><div className="rating-ends"><small>Poor</small><small>Excellent</small></div></fieldset>
   {questions.map(([key,label])=><fieldset className="feedback-question" key={key}><legend>{label}</legend><div className="feedback-options">{['yes','no'].map(answer=><label key={answer}><input type="radio" name={key} value={answer} required/><span>{answer==='yes'?'Yes':'No'}</span></label>)}</div></fieldset>)}
   <p className="field-note">Ratings appear only in aggregate after enough distinct guests and meetups. Safety answers inform restricted staff-only trends, not automatic penalties. Feedback is not a safety report; report an incident separately below.</p>
  </ActionForm>
 </article>;
}
