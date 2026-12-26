"use client";

import { useState, type FormEvent } from "react";

type Stage = "explore" | "request" | "chat" | "feedback" | "done";

function Pin({ className = "" }: {className?: string}) { return <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.7"/></svg>; }
function Coffee() {return <svg width="25" height="25" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Zm13 1h2a2.5 2.5 0 1 1 0 5h-2M3 21h16M8 3v2m5-2v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function Chevron() {return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 18 6-6-6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function CityMap() {
  return <div className="preview-map" aria-hidden="true">
    <svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" className="map-drawing">
      <defs><pattern id="city-grid" width="68" height="55" patternUnits="userSpaceOnUse" patternTransform="rotate(-19)"><rect width="68" height="55" fill="#110b08"/><rect x="5" y="5" width="57" height="44" rx="3" fill="#1d110d" stroke="#382218"/><path d="M0 0H68M0 0V55" stroke="#4f3327" strokeWidth="4"/><path d="M33 5v44M5 27h57" stroke="#3e2b21" strokeWidth="1.5"/></pattern></defs>
      <rect width="480" height="240" fill="url(#city-grid)"/>
      <path d="M-10 25 90 0 120 40 83 80 15 72Z M354 0 480 0 480 79 438 93 391 63Z M318 164 380 139 440 182 435 242 323 242Z" fill="#26120b"/>
      <path d="M407 0h73v42l-24 6-26-17Z" fill="#442419"/>
      <g fill="none" stroke="#110907" strokeWidth="12"><path d="M-20 178 500 18M101-20 246 260M-20 62 500 197M318-20 159 260"/></g>
      <g fill="none" stroke="#785445" strokeWidth="6"><path d="M-20 178 500 18M101-20 246 260M-20 62 500 197M318-20 159 260"/></g>
      <g fill="#c8aa9a" fontSize="9" fontFamily="Arial,sans-serif" letterSpacing="1"><text x="51" y="103">SECTOR 17</text><text x="328" y="111">SECTOR 26</text><text x="66" y="206">SECTOR 35</text><text x="388" y="218">PARK</text></g>
      <circle cx="244" cy="111" r="56" fill="#f18b63" fillOpacity=".06" stroke="#f18b63" strokeOpacity=".42" strokeDasharray="4 5"/><circle cx="244" cy="111" r="6" fill="#f18b63" stroke="#100a08" strokeWidth="3"/>
    </svg>
    <span className="map-tag tag-sports">Badminton</span><span className="map-tag tag-movie">Movies</span><span className="map-tag tag-coffee"><Coffee/> Coffee · 5 pm</span><span className="map-caption">Illustrative map</span>
  </div>;
}

export default function ProductPreview() {
  const [stage, setStage] = useState<Stage>("explore");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(0);
  const [sentMessage, setSentMessage] = useState("");
  const [draft, setDraft] = useState("");
  function reset() {setStage("explore");setMessage("");setRating(0);setSentMessage("");setDraft("");}
  function submitRequest(event: FormEvent<HTMLFormElement>) {event.preventDefault();setStage("chat");}
  function submitChat(event: FormEvent<HTMLFormElement>) {event.preventDefault();if(draft.trim()){setSentMessage(draft.trim());setDraft("");}}
  const title = stage === "explore" ? "What’s happening?" : stage === "request" ? "Request to join" : stage === "chat" ? "You’re in." : stage === "feedback" ? "How was it?" : "See you next time.";
  const progress = stage === "explore" ? 0 : stage === "request" ? 1 : stage === "chat" ? 2 : 3;
  return <div id="preview" className="preview-area" aria-label="Interactive Noxu product demonstration">
    <div className="preview-topline"><span><span className="demo-indicator"/> Interactive product preview</span><button className="reset-button" onClick={reset} type="button">Reset demo</button></div>
    <div className="app-preview">
      <div className="app-top"><span className="mini-wordmark">noxu<span>.</span></span><span className="app-location"><Pin/> Chandigarh</span></div>
      <div className="app-content" key={stage}>
        <div className="app-heading"><h2>{title}</h2><span className="app-demo-label">DEMO</span></div>
        {stage === "explore" && <><CityMap/><div className="plan-preview"><div className="plan-icon"><Coffee/></div><div className="plan-details"><small>Today · 5 PM</small><h3>Coffee after class</h3><p>Sector 26 · ₹100–250 · 2 spots left</p></div><Chevron/></div><button className="app-button" type="button" onClick={()=>setStage("request")}>Request to join <span aria-hidden="true">→</span></button></>}
        {stage === "request" && <form className="demo-form" onSubmit={submitRequest}><div className="request-summary"><div className="plan-icon"><Coffee/></div><div><strong>Coffee after class</strong><p>Today · 5 PM · Chandigarh</p></div></div><label htmlFor="hello">Say a quick hello to the host.</label><textarea id="hello" value={message} onChange={event=>setMessage(event.target.value)} placeholder="Hey, I'd love to join!" maxLength={180} rows={3}/><p className="demo-hint">This is a simulation. No request is sent.</p><button className="app-button" type="submit">Send demo request <span aria-hidden="true">→</span></button><button className="app-back" type="button" onClick={()=>setStage("explore")}>Back to plans</button></form>}
        {stage === "chat" && <div className="chat-demo"><div className="accepted-label"><span aria-hidden="true">✓</span> Demo request accepted</div><div className="chat-thread"><div className="chat-message"><span className="avatar">A</span><div><small>Aanya · Host</small><p>Hey! See you all at 5?</p></div></div><div className="chat-message own"><div><small>You</small><p>{sentMessage || "Sounds good!"}</p></div></div><div className="chat-message"><span className="avatar alternate">R</span><div><small>Rohan</small><p>Got us a table outside.</p></div></div></div><form className="chat-input-row" onSubmit={submitChat}><input aria-label="Demo chat message" placeholder="Write a demo message" value={draft} onChange={event=>setDraft(event.target.value)} maxLength={100}/><button type="submit" disabled={!draft.trim()} aria-label="Send demo message">↑</button></form><button className="app-button" type="button" onClick={()=>setStage("feedback")}>Preview after the meetup <span aria-hidden="true">→</span></button></div>}
        {stage === "feedback" && <div className="feedback-demo"><div className="accepted-label"><span aria-hidden="true">✓</span> Demo plan completed</div><p>Rate your experience with the host.</p><div className="ratings" role="group" aria-label="Rate the host from 1 to 5">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={`${n} out of 5`} aria-pressed={rating===n} className={rating===n?"chosen":""} onClick={()=>setRating(n)}>{n}</button>)}</div><div className="rating-label"><span>Not great</span><span>Really good</span></div><p className="demo-hint">Your rating is only used in this preview.</p><button className="app-button" disabled={!rating} type="button" onClick={()=>setStage("done")}>Submit demo feedback <span aria-hidden="true">→</span></button></div>}
        {stage === "done" && <div className="done-demo" role="status"><span className="done-mark" aria-hidden="true">✓</span><h3>That’s Noxu.</h3><p>One plan, a few new people, and a reason to get out.</p><button className="app-button" type="button" onClick={reset}>Start again <span aria-hidden="true">→</span></button></div>}
      </div>
      <div className="app-progress" aria-label={`Demo step ${progress+1} of 4`}>{["Discover","Join","Chat","Meet"].map((label,i)=><span key={label} className={i<=progress?"active":""}><i/>{label}</span>)}</div>
    </div>
    <div className="preview-foot"><span>Sample plan, not a live event.</span><span>Discover · Join · Meet</span></div>
  </div>;
}
