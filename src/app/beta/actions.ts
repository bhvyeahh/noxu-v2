'use server';
import {revalidatePath} from 'next/cache';
import {requireProfile} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
import {betaError} from '@/lib/safety';
export async function submitAppeal(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile(),details=textValue(form,'details');
 if(details.length<10||details.length>1000)return {error:betaError('invalid_appeal')};
 const {error}=await supabase.rpc('noxu_submit_appeal',{p_details:details});
 if(error)return {error:betaError(error.message)};
 revalidatePath('/beta');revalidatePath('/admin');return {success:'Your appeal was submitted. Check Account access for the decision.'};
}
