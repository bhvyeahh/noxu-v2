'use server';
import {requireBeta} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
import {uuidValid} from '@/lib/plans';
import {betaError} from '@/lib/safety';
import {revalidatePath} from 'next/cache';
export async function reportVenue(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireBeta(),id=textValue(form,'plan_id'),details=textValue(form,'details');
 if(!uuidValid(id)||details.length<5||details.length>1500)return {error:betaError('invalid_report')};
 const {error}=await supabase.rpc('noxu_safety_action',{p_plan_id:id,p_member_id:null,p_action:'report',p_category:'unsafe_venue',p_details:details});
 if(error)return {error:betaError(error.message)};
 revalidatePath('/safety');revalidatePath('/admin');return {success:'Venue concern recorded privately. Staff review when available.'};
}
