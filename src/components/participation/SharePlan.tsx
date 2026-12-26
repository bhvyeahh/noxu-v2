'use client';
import {useState} from 'react';

export function SharePlan({message}:{message:string}){
 const [feedback,setFeedback]=useState('');
 async function share(){
  try{
   if(navigator.share){await navigator.share({title:'My Noxu meetup',text:message});setFeedback('Share completed.');}
   else if(navigator.clipboard){await navigator.clipboard.writeText(message);setFeedback('Copied. Send it to someone you trust.');}
   else setFeedback('Copy the details below manually.');
  }catch(error){if(error instanceof Error&&error.name==='AbortError')return;setFeedback('Could not share automatically. Copy the details below.');}
 }
 return <div className="share-plan"><button type="button" className="account-primary" onClick={share}>Share plan with trusted contact</button>{feedback&&<p className="field-note" role="status">{feedback}</p>}<details><summary>View message to copy</summary><textarea aria-label="Shareable meetup details" readOnly value={message} rows={6}/></details><p className="field-note">This is manual sharing. Noxu does not store your contact, send alerts or track you.</p></div>;
}
