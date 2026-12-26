'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireUser, requireProfile } from '@/lib/session';
import { readProfile, textValue, type ActionState } from '@/lib/account';

export async function saveProfile(_:ActionState,form:FormData):Promise<ActionState>{
  const {supabase,user}=await requireUser();
  const parsed=readProfile(form);
  if('error' in parsed)return {error:parsed.error};
  const {error}=await supabase.from('profiles').upsert({id:user.id,...parsed.data},{onConflict:'id'});
  if(error)return {error:'Could not save your profile. Check your details and try again.'};
  revalidatePath('/'); revalidatePath('/profile'); revalidatePath('/explore');revalidatePath('/beta');
  if(textValue(form,'mode')==='edit')return {success:'Your profile is updated.'};
  redirect('/explore');
}
function imageMime(bytes:Uint8Array){
  if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';
  if(bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'image/webp';
  return null;
}
export async function uploadAvatar(_:ActionState,form:FormData):Promise<ActionState>{
  const {supabase,user}=await requireUser();
  const file=form.get('avatar');
  if(!(file instanceof File)||file.size===0||file.size>2097152)return {error:'Choose an image up to 2 MB.'};
  const mime=imageMime(new Uint8Array(await file.slice(0,12).arrayBuffer()));
  if(!mime||mime!==file.type)return {error:'Choose a valid JPEG, PNG or WebP image.'};
  const {error}=await supabase.storage.from('noxu-avatars').upload(`${user.id}/avatar`,file,{contentType:mime,cacheControl:'60',upsert:true});
  if(error)return {error:'Could not upload your photo. Check the image and try again.'};
  revalidatePath('/onboarding'); revalidatePath('/'); revalidatePath('/profile'); revalidatePath('/explore');revalidatePath('/beta');
  if(textValue(form,'continue_explore')==='yes')redirect('/explore');
  return {success:'Photo saved.'};
}
export async function removeAvatar():Promise<ActionState>{
  const {supabase,user}=await requireUser();
  const {error}=await supabase.storage.from('noxu-avatars').remove([`${user.id}/avatar`]);
  if(error)return {error:'Could not remove your photo. Try again.'};
  revalidatePath('/onboarding'); revalidatePath('/'); revalidatePath('/profile'); revalidatePath('/explore');revalidatePath('/beta');
  return {success:'Photo removed.'};
}
export async function joinWaitlist():Promise<ActionState>{
  const {supabase,user}=await requireProfile();
  const {error}=await supabase.from('waitlist').insert({user_id:user.id});
  if(error&&error.code!=='23505')return {error:'Could not save your early-access preference. Try again.'};
  revalidatePath('/explore');revalidatePath('/beta');return {success:'You’re on the early-access list.'};
}
export async function leaveWaitlist():Promise<ActionState>{
  const {supabase,user}=await requireProfile();
  const {error}=await supabase.from('waitlist').delete().eq('user_id',user.id);
  if(error)return {error:'Could not remove your early-access preference. Try again.'};
  revalidatePath('/explore');revalidatePath('/beta');return {success:'You’ve left the early-access list.'};
}
