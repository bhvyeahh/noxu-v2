'use server';
import {revalidatePath} from 'next/cache';
import {createClient} from '@/lib/supabase/server';
import {uuidValid} from '@/lib/plans';
import {contactPattern,REPORT_CATEGORIES} from '@/lib/safety';
import {chatError,type Mutation} from '@/lib/communication';

async function client(){
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user||!user.email_confirmed_at||user.is_anonymous)return null;
 return supabase;
}
export async function sendMessage(id:string,body:string,nonce:string):Promise<Mutation>{
 if(typeof id!=='string'||typeof body!=='string'||typeof nonce!=='string'||!uuidValid(id)||!uuidValid(nonce)||body.trim().length<1||body.trim().length>600)return {error:chatError('invalid_message')};
 if(contactPattern.test(body))return {error:chatError('no_contacts')};
 const supabase=await client();if(!supabase)return {error:'Your session expired. Sign in again.'};
 const {error}=await supabase.rpc('noxu_chat_send',{p_id:id,p_body:body.trim(),p_nonce:nonce});
 if(error)return {error:chatError(error.message)};
 return {success:'Sent'};
}
export async function reportMessage(id:string,messageId:string,category:string,details:string,block:boolean):Promise<Mutation>{
 if(typeof id!=='string'||typeof messageId!=='string'||typeof category!=='string'||typeof details!=='string'||typeof block!=='boolean'||!uuidValid(id)||!uuidValid(messageId)||!REPORT_CATEGORIES.some(c=>c[0]===category)||details.trim().length<5||details.length>1500)return {error:chatError('invalid_report')};
 const supabase=await client();if(!supabase)return {error:'Your session expired. Sign in again.'};
 const {error}=await supabase.rpc('noxu_chat_report',{p_id:id,p_message:messageId,p_category:category,p_details:details.trim(),p_block:block});
 if(error)return {error:chatError(error.message)};
 for(const p of ['/admin','/inbox','/chat','/safety','/my-plans','/explore'])revalidatePath(p);
 return {success:'Report and message evidence submitted privately.'};
}

export async function acknowledgeChat(id:string,messageId:string):Promise<Mutation>{
 if(typeof id!=='string'||typeof messageId!=='string'||!uuidValid(id)||!uuidValid(messageId))return {error:'Invalid message.'};
 const supabase=await client();if(!supabase)return {error:'Session expired.'};
 const {error}=await supabase.rpc('noxu_chat_ack',{p_id:id,p_message:messageId});
 return error?{error:chatError(error.message)}:{success:'Read'};
}
