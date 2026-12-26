'use server';
import {revalidatePath} from 'next/cache';
import {requireProfile} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
import {uuidValid} from '@/lib/plans';
import {betaError} from '@/lib/safety';
export async function submitFeedback(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile();
 const id=textValue(form,'plan_id'),stars=Number(textValue(form,'stars')),comfortable=textValue(form,'comfortable'),boundaries=textValue(form,'boundaries'),again=textValue(form,'again');
 if(!uuidValid(id)||!Number.isInteger(stars)||stars<1||stars>5||![comfortable,boundaries,again].every(v=>v==='yes'||v==='no'))return {error:betaError('invalid_feedback')};
 const {error}=await supabase.rpc('noxu_submit_feedback',{p_id:id,p_stars:stars,p_comfortable:comfortable==='yes',p_boundaries:boundaries==='yes',p_again:again==='yes'});
 if(error)return {error:betaError(error.message)};
 revalidatePath('/my-plans');revalidatePath('/my-plans/'+id);revalidatePath('/admin');
 return {success:'Your feedback is saved privately.'};
}
