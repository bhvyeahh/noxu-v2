'use server';
import {revalidatePath} from 'next/cache';
import {createClient} from '@/lib/supabase/server';
import {uuidValid} from '@/lib/plans';
import type {Mutation} from '@/lib/communication';
export async function markInboxRead(id:string|null,all:boolean):Promise<Mutation>{
 if(typeof all!=='boolean'||(!all&&(typeof id!=='string'||!uuidValid(id))))return {error:'Invalid notification.'};
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user||!user.email_confirmed_at||user.is_anonymous)return {error:'Your session expired.'};
 const {error}=await supabase.rpc('noxu_inbox_read',{p_id:all?null:id,p_all:all});
 if(error)return {error:'Could not update notification.'};
 revalidatePath('/inbox');return {success:'Read'};
}
