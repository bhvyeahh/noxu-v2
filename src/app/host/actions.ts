'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireProfile,requireBeta } from '@/lib/session';
import { textValue } from '@/lib/account';
import { readHostPlan,type HostState } from '@/lib/hosting';
import { uuidValid } from '@/lib/plans';
import {validVenue} from '@/lib/venues';
import {betaError,CONSENT_VERSION,contactPattern} from '@/lib/safety';

function explain(message:string) {
  switch(message){
    case 'plan_limit': return 'You have 20 active plans or drafts. Cancel one before starting another.';
    case 'stale_plan': return 'This plan changed in another tab. Reopen it before saving.';
    case 'plan_locked': return 'This plan is cancelled or has already started.';
    case 'plan_unavailable': return 'This plan is not available to your account.';
    case 'profile_required': return 'Complete your verified account profile first.';
    case 'invalid_plan': return 'Check your plan details, future time and estimated cost.';
    default: return betaError(message);
  }
}
function refresh(id:string) {
  revalidatePath('/host');
  revalidatePath('/explore');
  revalidatePath('/saved');revalidatePath('/my-plans');revalidatePath(`/my-plans/${id}`);
  revalidatePath(`/explore/${id}`);
  revalidatePath(`/host/${id}`);
}
export async function saveHostedPlan(_:HostState,form:FormData):Promise<HostState> {
  const {supabase}=await requireBeta();
  const read=readHostPlan(form);
  if('error' in read)return {error:read.error};
  const {id,revision,publish,payload}=read.data;
  const venueId=textValue(form,'venue_id'),consent=textValue(form,'consent')==='yes';
  if(payload.capacity<3||payload.capacity>6||payload.duration_minutes>180)return {error:betaError('group_rules')};
  const venueConsent=textValue(form,'venue_consent')==='yes';
  const input={name:textValue(form,'venue_name'),city:payload.city,locality:payload.locality,address:textValue(form,'venue_address'),kind:textValue(form,'venue_kind')};
  const hasNew=Boolean(input.name||input.address||input.kind);
  if(!venueId&&(publish||hasNew)&&!validVenue(input))return {error:betaError('invalid_venue')};
  if((publish||(!venueId&&hasNew))&&!venueConsent)return {error:betaError('public_venue_consent')};
  if(venueId&&!uuidValid(venueId))return {error:'Invalid venue.'};
  if(publish&&!consent)return {error:betaError('consent_required')};
  if(contactPattern.test(payload.title+' '+payload.description+' '+payload.locality))return {error:betaError('no_contacts')};
  const {data,error}=await supabase.rpc('noxu_host_save',{p_id:id,p_revision:revision,p_payload:{...payload,venue_id:venueId||null,venue_input:!venueId&&hasNew?input:null,venue_consent:venueConsent,consent_version:consent?CONSENT_VERSION:null},p_publish:publish});
  if(error)return {error:explain(error.message)};
  if(typeof data!=='string'||!uuidValid(data))return {error:'Could not confirm your saved plan. Open Hosting before retrying.'};
  refresh(data);
  redirect(`/host/${data}?notice=${publish?'published':'draft'}`);
}
export async function cancelHostedPlan(_:HostState,form:FormData):Promise<HostState> {
  const {supabase}=await requireProfile();
  const id=textValue(form,'plan_id'),revision=Number(textValue(form,'revision'));
  if(!uuidValid(id)||!Number.isSafeInteger(revision)||revision<1||revision>2147483647)return {error:'Invalid plan.'};
  if(textValue(form,'confirm')!=='yes')return {error:'Confirm cancellation first.'};
  const {data,error}=await supabase.rpc('noxu_host_cancel',{p_id:id,p_revision:revision});
  if(error)return {error:explain(error.message)};
  if(data!==id)return {error:'Could not confirm cancellation. Refresh your Hosting page.'};
  refresh(id);
  redirect(`/host/${id}?notice=cancelled`);
}
