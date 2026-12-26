'use client';
import Link from 'next/link';
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type FormEvent} from 'react';
import {useRealtime} from './RealtimeProvider';
import {useLiveRefresh} from './useLiveRefresh';
import {typingMillis} from '@/lib/realtime';
import {type ChatSnapshot,type Message,chatTime,chatDay,modeLabel} from '@/lib/communication';
import {REPORT_CATEGORIES} from '@/lib/safety';
import {sendMessage,reportMessage,acknowledgeChat} from '@/app/chat/actions';

function MessageReport({id,message,onClose,onReported}:{id:string;message:Message;onClose:()=>void;onReported:(block:boolean)=>void}){
 const [category,setCategory]=useState<string>('harassment'),[details,setDetails]=useState(''),[block,setBlock]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{const r=await reportMessage(id,message.id,category,details,block);if(r.error)setError(r.error);else onReported(block);}catch{setError('Could not submit. Please try again.');}finally{setBusy(false);}}
 return <div className="chat-report-box"><div className="results-heading"><h3>Report this message</h3><button type="button" className="inline-link" onClick={onClose}>Close</button></div><blockquote>{message.body}</blockquote><form onSubmit={submit} className="account-form"><label className="account-field">Reason<select value={category} onChange={e=>setCategory(e.target.value)}>{REPORT_CATEGORIES.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label className="account-field">What happened?<textarea required minLength={5} maxLength={1500} rows={3} value={details} onChange={e=>setDetails(e.target.value)}/></label><label className="cancel-check"><input type="checkbox" checked={block} onChange={e=>setBlock(e.target.checked)}/> Also block this member (may end your participation)</label><p className="field-note">This message and your report will be kept privately for review. For immediate danger, seek help directly; Noxu is not an emergency service.</p>{error&&<p className="form-alert error" role="alert">{error}</p>}<button className="account-primary" disabled={busy}>{busy?'Submitting…':'Submit confidential report'}</button></form></div>;
}
export function ChatRoomView({initial}:{initial:ChatSnapshot}){
 const [snapshot,setSnapshot]=useState(initial),[body,setBody]=useState(''),[sending,setSending]=useState(false);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[connection,setConnection]=useState<'ok'|'retry'|'closed'>('ok');
 const [report,setReport]=useState<Message|null>(null),[typing,setTyping]=useState(false),[jump,setJump]=useState(false);
 const {status,typing:signalTyping}=useRealtime();
 const list=useRef<HTMLDivElement>(null),nearBottom=useRef(true);
 const inFlight=useRef<AbortController|null>(null),closed=useRef(false),alive=useRef(true);
 const nonce=useRef<{body:string;value:string}|null>(null),sendingRef=useRef(false);
 const lastAck=useRef<string|null>(null),ackPending=useRef<string|null>(null);
 const typingTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),idleTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const lastTyped=useRef(0),isTyping=useRef(false),typingQueue=useRef(Promise.resolve()),typingGeneration=useRef(0);
 const stopTyping=useCallback(()=>{
  if(idleTimer.current!==undefined)clearTimeout(idleTimer.current);
  if(!isTyping.current)return;
  isTyping.current=false;const generation=++typingGeneration.current;
  typingQueue.current=typingQueue.current.then(async()=>{if(generation===typingGeneration.current)await signalTyping(initial.plan_id,false);}).catch(()=>{});
 },[initial.plan_id,signalTyping]);
 const typeActivity=useCallback((value:string)=>{
  if(!value.trim()){stopTyping();return;}
  if(closed.current||sendingRef.current)return;
  const now=Date.now();
  if(now-lastTyped.current>=3000){
   lastTyped.current=now;isTyping.current=true;const generation=++typingGeneration.current;
   typingQueue.current=typingQueue.current.then(async()=>{if(generation===typingGeneration.current&&isTyping.current&&alive.current&&!closed.current)await signalTyping(initial.plan_id,true);}).catch(()=>{});
  }
  if(idleTimer.current!==undefined)clearTimeout(idleTimer.current);
  idleTimer.current=setTimeout(stopTyping,4500);
 },[initial.plan_id,signalTyping,stopTyping]);
 const showTyping=useCallback((ms:number)=>{
  if(typingTimer.current!==undefined)clearTimeout(typingTimer.current);
  setTyping(ms>0);
  if(ms>0)typingTimer.current=setTimeout(()=>setTyping(false),ms);
 },[]);
 const refresh=useCallback(async()=>{
  if(closed.current||!alive.current||inFlight.current||document.visibilityState!=='visible')return;
  const controller=new AbortController();inFlight.current=controller;
  const started=performance.now();
  try{
   const r=await fetch(`/api/communication/chat/${initial.plan_id}`,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});
   if(!alive.current||closed.current||controller.signal.aborted)return;
   if(r.status===401||r.status===403||r.status===404){
    closed.current=true;stopTyping();showTyping(0);setConnection('closed');setReport(null);setBody('');nonce.current=null;setJump(false);setSnapshot(s=>({...s,messages:[]}));return;
   }
   if(!r.ok)throw new Error('refresh');
   const next=await r.json() as ChatSnapshot;
   if(!alive.current||closed.current||controller.signal.aborted)return;
   setSnapshot(next);setConnection('ok');showTyping(next.mode==='open'?Math.max(0,typingMillis(next.typing_for_ms)-(performance.now()-started)):0);
   if(next.mode!=='open'){stopTyping();if(next.mode==='waiting'){setReport(null);setBody('');nonce.current=null;setJump(false);}}
  }catch{if(alive.current&&!controller.signal.aborted&&!closed.current){setConnection('retry');showTyping(0);}}
  finally{if(inFlight.current===controller)inFlight.current=null;}
 },[initial.plan_id,showTyping,stopTyping]);
 useEffect(()=>{
  alive.current=true;closed.current=false;
  function visibility(){if(document.visibilityState!=='visible')stopTyping();}
  document.addEventListener('visibilitychange',visibility);
  return()=>{alive.current=false;inFlight.current?.abort();inFlight.current=null;stopTyping();if(typingTimer.current!==undefined)clearTimeout(typingTimer.current);document.removeEventListener('visibilitychange',visibility);};
 },[stopTyping]);
 const requestRefresh=useLiveRefresh(refresh,['conversation','typing','membership','inbox']);
 const last=snapshot.messages.at(-1)?.id;
 const acknowledge=useCallback(()=>{
  if(!last||closed.current||!nearBottom.current||document.visibilityState!=='visible'||lastAck.current===last||ackPending.current===last)return;
  ackPending.current=last;
  void acknowledgeChat(initial.plan_id,last).then(r=>{
   if(!r.error&&alive.current){lastAck.current=last;window.dispatchEvent(new Event('noxu-inbox-change'));}
  }).catch(()=>{}).finally(()=>{if(ackPending.current===last)ackPending.current=null;});
 },[initial.plan_id,last]);
 useLayoutEffect(()=>{
  if(nearBottom.current&&list.current)list.current.scrollTop=list.current.scrollHeight;
 },[last]);
 useEffect(()=>{
  // Retry failed acknowledgments on a later snapshot; never mark unseen messages as read.
  acknowledge();
  document.addEventListener('visibilitychange',acknowledge);window.addEventListener('focus',acknowledge);
  return()=>{document.removeEventListener('visibilitychange',acknowledge);window.removeEventListener('focus',acknowledge);};
 },[acknowledge,snapshot]);
 function scrollLatest(){nearBottom.current=true;setJump(false);if(list.current)list.current.scrollTop=list.current.scrollHeight;acknowledge();}
 function onScroll(e:React.UIEvent<HTMLDivElement>){const n=e.currentTarget;nearBottom.current=n.scrollHeight-n.scrollTop-n.clientHeight<80;setJump(!nearBottom.current);if(nearBottom.current)acknowledge();}
 async function submit(e:FormEvent){
  e.preventDefault();
  if(sendingRef.current||closed.current||snapshot.mode!=='open'||!body.trim())return;
  const text=body.trim();
  if(!nonce.current||nonce.current.body!==text)nonce.current={body:text,value:crypto.randomUUID()};
  sendingRef.current=true;setSending(true);setError('');setNotice('');stopTyping();
  try{
   const result=await sendMessage(initial.plan_id,text,nonce.current.value);
   if(!alive.current||closed.current)return;
   if(result.error){setError(result.error);requestRefresh();}
   else{setBody('');nonce.current=null;nearBottom.current=true;setJump(false);requestRefresh();}
  }catch{if(alive.current&&!closed.current){setError('Could not confirm delivery. Retry the same message; duplicates are prevented.');requestRefresh();}}
  finally{sendingRef.current=false;if(alive.current)setSending(false);}
 }
 function reported(block:boolean){
  setReport(null);setNotice('Report submitted privately.');
  if(block){stopTyping();showTyping(0);inFlight.current?.abort();inFlight.current=null;setBody('');nonce.current=null;setSnapshot(s=>({...s,messages:[]}));}
  requestRefresh();
 }
 const unavailable=connection==='closed';
 const live=connection==='ok'&&status==='live';
 const statusLabel=unavailable?'Access ended':connection==='retry'?'Reconnecting…':status==='connecting'?'Connecting…':live?'Live updates':'Automatic refresh';
 return <section className="chat-workspace">
  <header className="chat-heading"><div className="chat-heading-title"><span className="conversation-avatar" aria-hidden="true">{snapshot.title.slice(0,1).toUpperCase()}</span><div><h1>{snapshot.title}</h1><p>{snapshot.confirmed}/{snapshot.capacity} confirmed · {modeLabel(snapshot.mode)}</p></div></div><Link className="outline-button" href={`/my-plans/${initial.plan_id}`}>Meetup &amp; safety</Link></header>
  <div className="chat-policy"><span>Group only · No contact details</span><span className={`chat-connection ${live&&!unavailable?'connected':''}`} role="status"><i aria-hidden="true"/>{statusLabel}</span></div>
  {unavailable?<div className="chat-empty"><h2>Conversation unavailable.</h2><p>Your membership, access or chat window has ended. You can still use the plan’s safety controls to report a concern.</p><Link href="/my-plans" className="outline-button">My plans</Link></div>:snapshot.mode==='waiting'?<div className="chat-empty"><h2>Waiting for the group.</h2><p>Chat unlocks once the host and at least two eligible guests are confirmed. No one-to-one messages.</p></div>:<>
  <div className="chat-feed">
   <div ref={list} className="chat-messages" role="log" aria-live="polite" aria-relevant="additions" aria-label="Group messages" onScroll={onScroll}>
    {snapshot.messages.length===100&&<p className="chat-date">Most recent 100 messages</p>}
    {snapshot.messages.length===0&&<div className="chat-empty"><h2>Start the conversation.</h2><p>Say hello, coordinate your arrival, and stick to the agreed public plan.</p></div>}
    {snapshot.messages.map((m,i)=>{const day=chatDay(m.created_at),previous=i>0?chatDay(snapshot.messages[i-1].created_at):null;return <div key={m.id}>{day!==previous&&<div className="chat-date">{day}</div>}<article className={`chat-line ${m.own?'own':''}`}>{!m.own&&<span className="chat-initial" aria-hidden="true">{m.sender_name.slice(0,1).toUpperCase()}</span>}<div className="chat-bubble">{!m.own&&<strong className="chat-author">{m.sender_name}</strong>}<p>{m.body}</p><footer><time dateTime={m.created_at}>{chatTime(m.created_at)}</time>{!m.own&&<button type="button" onClick={()=>{setReport(m);setNotice('');}}>Report</button>}</footer></div></article></div>;})}
   </div>
   {jump&&<button type="button" className="chat-jump" onClick={scrollLatest}>Jump to latest <span aria-hidden="true">↓</span></button>}
  </div>
  {report&&snapshot.messages.some(m=>m.id===report.id)&&<MessageReport id={initial.plan_id} message={report} onClose={()=>setReport(null)} onReported={reported}/>}
  {notice&&<p className="chat-notice" role="status">{notice}</p>}
  {snapshot.mode==='open'?<>
   <div className="chat-typing" role="status" aria-live="polite">{typing&&<><span className="typing-dots" aria-hidden="true"><i/><i/><i/></span><span>Someone is typing…</span></>}</div>
   <form className="chat-compose" onSubmit={submit}>
    <label className="sr-only" htmlFor="chat-text">Message the group</label>
    <textarea id="chat-text" value={body} onChange={e=>{setBody(e.target.value);typeActivity(e.target.value);}} onBlur={stopTyping} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&window.matchMedia('(pointer:fine)').matches){e.preventDefault();e.currentTarget.form?.requestSubmit();}}} rows={2} maxLength={600} placeholder="Message the group…" readOnly={sending}/>
    <button className="primary-button" disabled={sending||!body.trim()} type="submit">{sending?'Sending…':'Send'} <span aria-hidden="true">↑</span></button>
    <p className="field-note">{body.length}/600 · Keep it about the meetup.</p>{error&&<p className="form-alert error" role="alert">{error}</p>}
   </form>
  </>:<div className="chat-readonly">This meetup’s chat is read-only. You can still report messages until the conversation closes.</div>}
  </>}
  <footer className="chat-retention">Messages disappear from your view 24 hours after the expected end. Reported evidence is kept for safety review. <Link href="/safety">Safety information</Link></footer>
 </section>;
}
