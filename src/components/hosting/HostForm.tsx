'use client';

import {useActionState,useCallback,useState} from 'react';
import Link from 'next/link';
import {INTERESTS} from '@/lib/account';
import {INITIAL_HOST_STATE,formatDuration,parseIst,type PlanFields,type HostDetail} from '@/lib/hosting';
import {formatBudget,formatDate} from '@/lib/plans';
import {RULES} from '@/lib/safety';
import {VenuePicker} from './VenuePicker';
import type {PublicVenue} from '@/lib/venues';
import {saveHostedPlan} from '@/app/host/actions';

export function HostForm({initial,plan,bounds,initialVenue,paused=false}:{initial:PlanFields;plan?:HostDetail;bounds:{min:string;max:string};initialVenue?:PublicVenue|null;paused?:boolean}) {
  const [fields,setFields]=useState({...initial,capacity:Number(initial.capacity)>=3&&Number(initial.capacity)<=6?initial.capacity:'4',duration_minutes:Number(initial.duration_minutes)<=180?initial.duration_minutes:'90'});
  const [venueReady,setVenueReady]=useState(false);
  const updateVenue=useCallback((v:{city:string;locality:string;name:string;ready:boolean})=>{setFields(old=>({...old,city:v.city,locality:v.locality,venue:v.name}));setVenueReady(v.ready);},[]);
  const [state,submit,pending]=useActionState(saveHostedPlan,INITIAL_HOST_STATE);
  const published=plan?.status==='published';
  const starts=parseIst(fields.date,fields.time);
  const min=Number(fields.budget_min),max=Number(fields.budget_max);
  const validBudget=fields.budget_min!==''&&fields.budget_max!==''&&Number.isInteger(min)&&Number.isInteger(max)&&min>=0&&max>=min&&max<=100000;
  const set=(key:keyof PlanFields,value:string)=>setFields(old=>({...old,[key]:value}));
  return <div className="host-editor">
    <form action={submit} className="host-form account-form">
      {plan&&<><input type="hidden" name="plan_id" value={plan.id}/><input type="hidden" name="revision" value={plan.revision}/></>}
      <fieldset disabled={pending} className="host-section">
        <legend>What are we doing?</legend>
        <label className="account-field">Plan title<input name="title" value={fields.title} onChange={e=>set('title',e.target.value)} required minLength={3} maxLength={100} placeholder="Give people a reason to come out"/></label>
        <label className="account-field">Activity<select name="category" value={fields.category} onChange={e=>set('category',e.target.value)} required><option value="" disabled>Choose an activity</option>{INTERESTS.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="account-field">About the plan<textarea name="description" value={fields.description} onChange={e=>set('description',e.target.value)} required rows={5} maxLength={2000} placeholder="What will we do? Who might enjoy it? Anything to bring?"/><span className="field-note">{fields.description.length}/2000 · Visible to Noxu members. No phone numbers, links or private addresses.</span></label>
      </fieldset>
      <fieldset disabled={pending} className="host-section">
        <legend>Time &amp; place</legend>
        <div className="field-grid">
          <label className="account-field">Date<input type="date" name="date" min={bounds.min} max={bounds.max} value={fields.date} onChange={e=>set('date',e.target.value)} required/></label>
          <label className="account-field">Start time (IST)<input type="time" name="time" value={fields.time} onChange={e=>set('time',e.target.value)} required/></label>
        </div>
        <label className="account-field">Duration (minutes)<input type="number" name="duration_minutes" min={15} max={180} step={1} value={fields.duration_minutes} onChange={e=>set('duration_minutes',e.target.value)} required/><span className="field-note">15–180 minutes. Published groups meet between 8 AM and 9 PM IST.</span></label>
        <VenuePicker city={initial.city} locality={initial.locality} initialVenue={initialVenue} onChange={updateVenue}/>
      </fieldset>
      <fieldset disabled={pending} className="host-section">
        <legend>Group &amp; cost</legend>
        <label className="account-field">Total group size (including you)<input type="number" name="capacity" min={3} max={6} step={1} value={fields.capacity} onChange={e=>set('capacity',e.target.value)} required/><span className="field-note">3–6 people. No one-to-one plans during the beta.</span></label>
        <div className="field-grid">
          <label className="account-field">Minimum per person (₹)<input type="number" name="budget_min" min={0} max={100000} step={1} value={fields.budget_min} onChange={e=>set('budget_min',e.target.value)} required/></label>
          <label className="account-field">Maximum per person (₹)<input type="number" name="budget_max" min={0} max={100000} step={1} value={fields.budget_max} onChange={e=>set('budget_max',e.target.value)} required/></label>
        </div>
        <p className="field-note">Enter 0 for both if it is free. This is an estimate, not a payment collected by Noxu.</p>
      </fieldset>
      <div className="meetup-rules"><h3>Host agreement</h3><ul>{RULES.map(rule=><li key={rule}>{rule}</li>)}</ul><label className="cancel-check"><input name="consent" type="checkbox" value="yes"/> I agree to these rules before publishing.</label></div>
      {state.error&&<p className="form-alert error" role="alert">{state.error}</p>}
      <div className="host-submit">
        <Link href="/host" className="text-link">Back to hosting</Link>
        <div>
          {!published&&<button name="intent" value="draft" type="submit" disabled={pending} className="account-secondary">Save draft</button>}
          <button name="intent" value="publish" type="submit" disabled={pending||!venueReady||paused} className="account-primary">{pending?'Saving…':published?'Save changes':'Publish plan'}</button>
        </div>
      </div>
      <p className="field-note">{paused?'Publishing is temporarily paused. ':''}{!venueReady?'Confirm the public place above to enable publishing. ':''}{published?'Changes appear in Explore once saved.':'A draft is private. Publishing makes the plan available for join requests.'}</p>
    </form>
    <aside className="host-preview">
      <p className="host-preview-label">Live preview</p>
      <article className="host-preview-card">
        <div className="host-preview-cover"><span>{fields.category||'Activity'} · {fields.city}</span><h2>{fields.title||'Your next plan'}</h2><p>{starts?formatDate(starts.toISOString()):'Choose a date & time'}</p></div>
        <div className="host-preview-info">
          <p>{fields.venue||fields.locality||'Public meeting place'}</p>
          <dl><div><dt>Estimated cost</dt><dd>{validBudget?formatBudget({budget_min:min,budget_max:max}):'—'}</dd></div><div><dt>Group size</dt><dd>{Number(fields.capacity)>=3&&Number(fields.capacity)<=6?fields.capacity+' people':'—'}</dd></div><div><dt>Duration</dt><dd>{Number(fields.duration_minutes)>=15&&Number(fields.duration_minutes)<=180?formatDuration(Number(fields.duration_minutes)):'—'}</dd></div></dl>
          <p className="preview-description">{fields.description||'Your description will appear here.'}</p>
        </div>
      </article>
      <p className="field-note">Members see the agreed public venue before requesting. No personal GPS is collected.</p>
    </aside>
  </div>;
}
