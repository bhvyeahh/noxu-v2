'use server';
import { revalidatePath } from 'next/cache';
import { requireProfile } from '@/lib/session';
import { textValue, type ActionState } from '@/lib/account';
import { uuidValid } from '@/lib/plans';
export async function savePlan(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase,user}=await requireProfile(); const id=textValue(form,'plan_id');
 if(!uuidValid(id))return {error:'Invalid plan.'};
 const {error}=await supabase.from('saved_plans').insert({user_id:user.id,plan_id:id});
 if(error&&error.code!=='23505')return {error:'This plan may no longer be available. Refresh and try again.'};
 revalidatePath('/explore');revalidatePath(`/explore/${id}`);revalidatePath('/saved');return {success:'Plan saved.'};
}
export async function unsavePlan(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase,user}=await requireProfile(); const id=textValue(form,'plan_id');
 if(!uuidValid(id))return {error:'Invalid plan.'};
 const {error}=await supabase.from('saved_plans').delete().eq('user_id',user.id).eq('plan_id',id);
 if(error)return {error:'Could not remove this plan. Try again.'};
 revalidatePath('/explore');revalidatePath(`/explore/${id}`);revalidatePath('/saved');return {success:'Plan removed.'};
}
