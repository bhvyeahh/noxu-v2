'use server';
import {revalidatePath} from 'next/cache';
import {requireStaff} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
import {uuidValid} from '@/lib/plans';
export async function reviewPrivacy(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireStaff();const id=textValue(form,'user_id'),decision=textValue(form,'decision'),note=textValue(form,'note');
 if(!uuidValid(id)||!['reviewing','declined'].includes(decision)||note.length<3||note.length>500||textValue(form,'confirm')!=='yes')return {error:'Check the decision, member and note.'};
 const {error}=await supabase.rpc('noxu_staff_privacy_review',{p_user:id,p_decision:decision,p_note:note});
 if(error)return {error:'Could not save. The request may have been withdrawn or changed.'};
 revalidatePath('/admin/privacy');return {success:'Review saved. No account or data was deleted by this action.'};
}
