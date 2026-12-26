'use server';
import {revalidatePath} from 'next/cache';
import {requireProfile} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
export async function requestDeletion(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile();
 if(textValue(form,'confirm')!=='yes')return {error:'Confirm that you understand your current participation ends.'};
 const {error}=await supabase.rpc('noxu_request_deletion',{p_confirm:true});
 if(error)return {error:error.message==='staff_protected'?'Staff accounts must transfer/remove their role before requesting deletion.':'Could not submit your deletion request.'};
 revalidatePath('/account/privacy');revalidatePath('/beta');revalidatePath('/explore');return {success:'Deletion requested. Current participation has ended. Your request is not yet completed.'};
}
export async function withdrawDeletion():Promise<ActionState>{
 const {supabase}=await requireProfile();const {error}=await supabase.rpc('noxu_withdraw_deletion');
 if(error)return {error:'This request can no longer be withdrawn here. Contact the pilot organizer.'};
 revalidatePath('/account/privacy');revalidatePath('/beta');return {success:'Request withdrawn. Cancelled plans and previous requests do not reopen.'};
}
