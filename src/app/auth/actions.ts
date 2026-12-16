'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { appOrigin } from '@/lib/supabase/config';
import { emailValue, passwordValue, textValue, validEmail, validPassword, type ActionState } from '@/lib/account';
import { requireUser } from '@/lib/session';

function emailNotice() { return {success:'If the address is eligible, an email is on its way. Check your inbox and spam folder.'}; }
function authFailure(status?:number) { return {error:status===429?'Too many attempts. Please wait before trying again.':'We couldn’t complete that request. Check your details or try again.'}; }
export async function register(_:ActionState,form:FormData):Promise<ActionState>{
  const email=emailValue(form),password=passwordValue(form);
  if(!validEmail(email))return {error:'Enter a valid email address.'};
  if(!validPassword(password))return {error:'Use at least 10 characters (maximum 72 UTF-8 bytes).'};
  if(password!==passwordValue(form,'confirm_password'))return {error:'Your passwords don’t match.'};
  const supabase=await createClient();
  const {error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:`${appOrigin()}/auth/callback`}});
  if(error && error.status===429)return authFailure(429);
  if(error && !['user_already_exists','email_exists'].includes(error.code??''))return authFailure(error.status);
  redirect('/verify-email');
}
export async function login(_:ActionState,form:FormData):Promise<ActionState>{
  const email=emailValue(form),password=passwordValue(form);
  if(!validEmail(email)||!password||new TextEncoder().encode(password).length>72)return {error:'Enter your email and password.'};
  const supabase=await createClient();
  const {data,error}=await supabase.auth.signInWithPassword({email,password});
  if(error){if(error.code==='email_not_confirmed')return {error:'Confirm your email first. You can request another verification email.'};return error.status===429?authFailure(429):{error:'Email or password is incorrect. Try again or reset your password.'};}
  if(!data.user?.email_confirmed_at||data.user.is_anonymous){await supabase.auth.signOut({scope:'local'});return {error:'Verify your email to continue.'};}
  revalidatePath('/', 'layout');
  redirect('/explore');
}
export async function resendVerification(_:ActionState,form:FormData):Promise<ActionState>{
  const email=emailValue(form);
  if(!validEmail(email))return {error:'Enter a valid email address.'};
  const supabase=await createClient();
  const {error}=await supabase.auth.resend({type:'signup',email,options:{emailRedirectTo:`${appOrigin()}/auth/callback`}});
  if(error?.status===429)return authFailure(429);
  if(error && error.status && error.status>=500)return authFailure(error.status);
  return emailNotice();
}
export async function requestReset(_:ActionState,form:FormData):Promise<ActionState>{
  const email=emailValue(form);
  if(!validEmail(email))return {error:'Enter a valid email address.'};
  const supabase=await createClient();
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${appOrigin()}/auth/callback`});
  if(error?.status===429)return authFailure(429);
  if(error && error.status && error.status>=500)return authFailure(error.status);
  return emailNotice();
}
export async function confirmEmail(_:ActionState,form:FormData):Promise<ActionState>{
  const token_hash=textValue(form,'token_hash'),type=textValue(form,'type');
  if(!token_hash||token_hash.length>512||(type!=='email'&&type!=='recovery'))return {error:'This link is invalid. Request a new email.'};
  const supabase=await createClient();
  const {error}=await supabase.auth.verifyOtp({token_hash,type});
  if(error)return {error:'This link has expired or has already been used. Request a new email.'};
  revalidatePath('/', 'layout');
  redirect(type==='recovery'?'/reset-password':'/onboarding');
}
export async function updatePassword(_:ActionState,form:FormData):Promise<ActionState>{
  const {supabase}=await requireUser();
  const password=passwordValue(form);
  if(!validPassword(password))return {error:'Use at least 10 characters (maximum 72 UTF-8 bytes).'};
  if(password!==passwordValue(form,'confirm_password'))return {error:'Your passwords don’t match.'};
  const {error}=await supabase.auth.updateUser({password});
  if(error)return {error:'Could not change your password. Request a fresh reset link and try again.'};
  const {error:logoutError}=await supabase.auth.signOut({scope:'global'});
  if(logoutError) await supabase.auth.signOut({scope:'local'});
  redirect('/login?reset=1');
}
export async function googleLogin():Promise<ActionState>{
  if(process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED!=='true')return {error:'Google sign-in is not enabled yet.'};
  const supabase=await createClient();
  const {data,error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:`${appOrigin()}/auth/callback`}});
  if(error||!data.url)return {error:'Google sign-in is unavailable. Use your email instead.'};
  redirect(data.url);
}
export async function logout(){
  const supabase=await createClient();
  const {error}=await supabase.auth.signOut({scope:'local'});
  if(error)redirect('/profile?logout=failed');
  revalidatePath('/', 'layout');
  redirect('/login');
}
