import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/lib/account';

export async function requireUser() {
  const supabase=await createClient();
  const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user||!user.email_confirmed_at||user.is_anonymous) redirect('/login');
  return {supabase,user};
}
export async function getAccount() {
  const {supabase,user}=await requireUser();
  const {data,error}=await supabase.from('profiles').select('*').eq('id',user.id).maybeSingle();
  if(error) throw new Error('Could not load your profile. Check the Day 3 SQL migration and try again.');
  return {supabase,user,profile:data as Profile|null};
}
export async function requireProfile(){const account=await getAccount();if(!account.profile)redirect('/onboarding');return {...account,profile:account.profile};}
export async function getAvatar(supabase:Awaited<ReturnType<typeof createClient>>,userId:string){
  const {data}=await supabase.storage.from('noxu-avatars').createSignedUrl(`${userId}/avatar`,600);
  return data?.signedUrl??null;
}

// Public pages must not redirect signed-out visitors.
export async function getOptionalAccount() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return null;
  const supabase = await createClient();
  const {data:{user},error} = await supabase.auth.getUser();
  if(error || !user || !user.email_confirmed_at || user.is_anonymous) return null;
  const {data:profile,error:profileError} = await supabase.from('profiles').select('id').eq('id',user.id).maybeSingle();
  return { user, destination: profileError || profile ? '/explore' : '/onboarding' };
}
