'use client';

import {useEffect,useRef,useState} from 'react';
import {CITIES} from '@/lib/account';
import {mapUrl,VENUE_KINDS,validVenue,type PublicVenue,type VenueInput,type VenueSearchResult} from '@/lib/venues';

export function VenuePicker({city,locality,initialVenue,onChange}:{city:string;locality:string;initialVenue?:PublicVenue|null;onChange:(v:{city:string;locality:string;name:string;ready:boolean})=>void}){
 const existing=initialVenue?.active!==false?initialVenue:null;
 const [selected,setSelected]=useState<PublicVenue|null>(existing??null);
 const [place,setPlace]=useState<VenueInput>(existing??{name:'',city,locality,address:'',kind:''});
 const [consent,setConsent]=useState(false);
 const [query,setQuery]=useState('');
 const [results,setResults]=useState<VenueSearchResult|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const controller=useRef<AbortController|null>(null);
 const ready=consent&&Boolean(selected||validVenue(place));
 useEffect(()=>{onChange({city:place.city,locality:place.locality,name:place.name,ready});},[place.city,place.locality,place.name,ready,onChange]);
 useEffect(()=>{
  if(query.trim().length<2)return;
  const timer=setTimeout(()=>{void search(false);},450);
  return ()=>{clearTimeout(timer);controller.current?.abort();};
  // Only typed place/city changes trigger local suggestions, not the external API.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[query,place.city]);
 async function search(maps:boolean){
  controller.current?.abort();const abort=new AbortController();controller.current=abort;
  if(query.trim().length<2){setMessage('Enter at least two characters.');return;}
  setBusy(true);setMessage('');
  try{
   const params={q:query.trim(),city:place.city};
   const response=await (maps?fetch('/api/venues/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params),signal:abort.signal,cache:'no-store'}):fetch('/api/venues/search?'+new URLSearchParams(params),{signal:abort.signal,cache:'no-store'}));
   const data=await response.json();
   if(!response.ok)throw new Error(typeof data.error==='string'?data.error:'Search unavailable.');
   if(abort.signal.aborted)return;
   setResults(data as VenueSearchResult);
   if(maps&&data.provider==='not_configured')setMessage('Live map search is not configured yet. Use the map link or enter a named public place.');
   else if(maps&&data.provider==='limited')setMessage('Live search limit reached. You can still enter a public place.');
   else if(maps&&data.provider==='unavailable')setMessage('Map search is temporarily unavailable. Enter the location below.');
  }catch(e){if(!abort.signal.aborted)setMessage(e instanceof Error?e.message:'Search unavailable.');}
  finally{if(!abort.signal.aborted)setBusy(false);}
 }
 function edit<K extends keyof VenueInput>(key:K,value:VenueInput[K]){
  setSelected(null);setConsent(false);setPlace(old=>({...old,[key]:value}));
  if(key==='city'){setResults(null);setMessage('');setQuery('');setPlace({name:'',city:value,locality:'',address:'',kind:''});}
 }
 function choose(v:VenueInput|PublicVenue){
  controller.current?.abort();setSelected('id' in v?v:null);setPlace(v);setConsent(false);setResults(null);setQuery('');setBusy(false);setMessage('');
 }
 return <section className="venue-field venue-picker">
  <div className="venue-picker-title"><div><h3>Where are we meeting?</h3><p className="field-note">Choose a named, staffed public place. No approval wait.</p></div><span className="venue-pin" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span></div>
  {initialVenue?.active===false&&<p className="form-alert error">The previous venue is unavailable. Choose another public place.</p>}
  <label className="account-field">City<select name="city" value={place.city} onChange={e=>edit('city',e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
  <div className="venue-search-row"><label className="account-field">Find a place<input type="search" value={query} onChange={e=>{controller.current?.abort();setBusy(false);setQuery(e.target.value);setResults(null);setMessage('');}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void search(true);}}} maxLength={100} placeholder="Search a café, cinema, stadium…"/></label><button type="button" className="account-secondary" disabled={busy||query.trim().length<3} onClick={()=>void search(true)}>{busy?'Searching…':'Search maps'}</button></div>
  {message&&<p className="field-note" role="status">{message}</p>}
  {results&&<div className="venue-results" aria-live="polite">
   {results.saved.length>0&&<><p className="venue-result-label">Places used on Noxu</p>{results.saved.map(v=><button type="button" className="venue-result" key={v.id} onClick={()=>choose(v)}><strong>{v.name}</strong><small>{v.locality} · {v.address}</small><span>Use place →</span></button>)}</>}
   {results.suggestions.length>0&&<><p className="venue-result-label">Map suggestions · confirm before publishing</p>{results.suggestions.map((v,i)=><button type="button" className="venue-result" key={v.name+i} onClick={()=>choose(v)}><strong>{v.name}</strong><small>{v.address}</small><span>Use place →</span></button>)}</>}
   {!results.saved.length&&!results.suggestions.length&&<p className="field-note">No matches yet. Enter the public place below.</p>}
  </div>}
  <a className="inline-link" href={mapUrl(query||place.name,place.address,place.city)} target="_blank" rel="noopener noreferrer">Look up on Google Maps ↗</a>
  <div className="venue-selected">
   {selected?<><div className="venue-picked-label"><div><strong>{selected.name}</strong><p>{selected.address}</p><small>{selected.source==='legacy_reviewed'?'Previously listed by staff':'Host-provided location'}</small></div><button type="button" className="text-link" onClick={()=>{setSelected(null);setConsent(false);}}>Edit place</button></div><input type="hidden" name="venue_name" value={place.name}/><input type="hidden" name="venue_address" value={place.address}/><input type="hidden" name="venue_kind" value={place.kind}/><input type="hidden" name="locality" value={place.locality}/></>:<>
    <p className="venue-result-label">Place details</p>
    <label className="account-field">Public place name<input name="venue_name" value={place.name} onChange={e=>edit('name',e.target.value)} maxLength={100} placeholder="e.g. a named café or stadium"/></label>
    <div className="field-grid"><label className="account-field">Venue type<select name="venue_kind" value={place.kind} onChange={e=>edit('kind',e.target.value)}><option value="">Select type</option>{VENUE_KINDS.map(k=><option key={k}>{k}</option>)}</select></label><label className="account-field">General area<input name="locality" value={place.locality} onChange={e=>edit('locality',e.target.value)} minLength={2} maxLength={100} required placeholder="e.g. Sector 17"/></label></div>
    <label className="account-field">Public address<textarea name="venue_address" value={place.address} onChange={e=>edit('address',e.target.value)} rows={2} maxLength={200} placeholder="Public entrance and street or landmark"/></label>
   </>}
  </div>
  <input type="hidden" name="venue_id" value={selected?.id??''}/><input type="hidden" name="venue" value={place.name}/>
  <label className="cancel-check"><input type="checkbox" name="venue_consent" value="yes" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I confirm this is a real, staffed, publicly accessible venue where the group can meet during opening hours.</label>
  <p className="field-note">Check current hours and suitability. Members see the venue before joining. No private homes, hotel rooms or personal GPS.</p>
  <p className="field-note venue-attribution">Map suggestions: <a href="https://www.geoapify.com/" target="_blank" rel="noopener">Geoapify</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></p>
 </section>;
}
