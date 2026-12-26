'use server';
import {revalidatePath} from 'next/cache';
import {requireStaff} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
import {uuidValid} from '@/lib/plans';
export async function savePilot(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireStaff();
 if(textValue(form,'confirm')!=='yes')return {error:'Confirm the change first.'};
 const mode=textValue(form,'mode'),activity=textValue(form,'activity');
 if(!['open','invite'].includes(mode)||!['open','pause'].includes(activity))return {error:'Choose valid settings.'};
 const {error}=await supabase.rpc('noxu_staff_pilot_settings',{p_invite_only:mode==='invite',p_paused:activity==='pause'});
 if(error)return {error:'Could not save pilot settings.'};
 revalidatePath('/admin/pilot');revalidatePath('/beta');revalidatePath('/explore');return {success:'Pilot settings saved.'};
}
export async function createInvite():Promise<ActionState>{
 const {supabase}=await requireStaff();
 const {data,error}=await supabase.rpc('noxu_staff_create_invite');
 if(error||typeof data!=='string')return {error:error?.message==='invite_mode_required'?'Switch to invite-only mode first.':error?.message==='invite_limit'?'You already have 100 outstanding invitations.':'Could not create an invitation.'};
 revalidatePath('/admin/pilot');
 return {success:'Copy this code now; it is not recoverable later: '+data};
}
export async function revokeInvite(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireStaff();const id=textValue(form,'id');
 if(!uuidValid(id)||textValue(form,'confirm')!=='yes')return {error:'Confirm invalidating this unused code.'};
 const {error}=await supabase.rpc('noxu_staff_revoke_invite',{p_id:id});
 if(error)return {error:'This invitation could not be revoked. It may already be closed.'};
 revalidatePath('/admin/pilot');return {success:'Invitation revoked.'};
}
