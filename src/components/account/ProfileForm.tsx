'use client';
import { useState } from 'react';
import { CITIES,INTERESTS,AVAILABILITY,type Profile } from '@/lib/account';
import { saveProfile } from '@/app/profile/actions';
import { ActionForm } from './ActionForm';

export function ProfileForm({profile,mode,maxBirthDate}:{profile:Profile|null;mode:'create'|'edit';maxBirthDate:string}){
  const [name,setName]=useState(profile?.display_name??'');
  const [birth,setBirth]=useState(profile?.date_of_birth??'');
  const [city,setCity]=useState(profile?.city??'');
  const [bio,setBio]=useState(profile?.bio??'');
  const [interests,setInterests]=useState<string[]>(profile?.interests??[]);
  const [availability,setAvailability]=useState<string[]>(profile?.availability??[]);
  function toggleInterest(value:string){setInterests(old=>old.includes(value)?old.filter(i=>i!==value):old.length<6?[...old,value]:old);}
  function toggleAvailability(value:string){setAvailability(old=>old.includes(value)?old.filter(i=>i!==value):[...old,value]);}
  return <ActionForm action={saveProfile} label={mode==='create'?'Finish setup':'Save changes'} pendingLabel="Saving…" className="profile-form">
    <input type="hidden" name="mode" value={mode}/>
    <fieldset className="profile-section"><legend>01 / About you</legend><div className="field-grid">
      <label className="account-field">Display name<input name="display_name" value={name} onChange={e=>setName(e.target.value)} autoComplete="nickname" minLength={2} maxLength={50} required placeholder="Your name"/><span className="field-note">Shown to members on plans you publish.</span></label>
      <label className="account-field">Date of birth<input name="date_of_birth" type="date" value={birth} onChange={e=>setBirth(e.target.value)} min="1900-01-01" max={maxBirthDate} required/><span className="field-note">18+ only. Your birth date is private.</span></label>
    </div><label className="account-field">Your city<select name="city" value={city} onChange={e=>setCity(e.target.value)} required><option value="" disabled>Choose your city</option>{CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
    <label className="account-field">A little about you <span className="optional">Optional</span><textarea name="bio" value={bio} onChange={e=>setBio(e.target.value)} maxLength={240} rows={3} placeholder="What do you like doing on a free evening?"/><span className="field-note">{bio.length}/240 characters. Don’t include your phone number or address.</span></label></fieldset>
    <fieldset className="profile-section"><legend>02 / Your kind of plans</legend><p className="field-note">Pick 1–6 interests. You can change them anytime. {interests.length}/6 selected.</p><div className="choice-grid">{INTERESTS.map(i=><label className={`choice ${interests.includes(i)?'selected':''}`} key={i}><input type="checkbox" name="interests" value={i} checked={interests.includes(i)} onChange={()=>toggleInterest(i)} disabled={!interests.includes(i)&&interests.length>=6}/><span>{i}</span></label>)}</div></fieldset>
    <fieldset className="profile-section"><legend>03 / When are you free?</legend><p className="field-note">Optional. These preferences will help us personalize future discovery.</p><div className="choice-grid">{AVAILABILITY.map(i=><label className={`choice ${availability.includes(i)?'selected':''}`} key={i}><input type="checkbox" name="availability" value={i} checked={availability.includes(i)} onChange={()=>toggleAvailability(i)}/><span>{i}</span></label>)}</div></fieldset>
  </ActionForm>;
}
