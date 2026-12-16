import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { appOrigin } from '@/lib/supabase/config';
export async function GET(request:NextRequest){
  const code=request.nextUrl.searchParams.get('code');
  const origin=appOrigin();
  if(code){const supabase=await createClient();const {error}=await supabase.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL('/explore',origin));}
  return NextResponse.redirect(new URL('/login?callback=failed',origin));
}
