'use server';
import {redirect} from 'next/navigation';
import {requireProfile} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
export async function claimInvite(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile();
 if(textValue(form,'ack')!=='yes')return {error:'Read and accept the beta rules and privacy notice.'};
 const {data,error}=await supabase.rpc('noxu_claim_invite',{p_code:textValue(form,'code').slice(0,100),p_ack:true});
 if(error)return {error:'Could not check your invitation. Please try again.'};
 if(data==='admitted'||data==='already')redirect('/explore');
 return {error:data==='limited'?'Too many attempts. Wait 15 minutes before trying again.':data==='ineligible'?'Complete your account checks or review your access status.':'This invitation is invalid, expired or already used.'};
}
