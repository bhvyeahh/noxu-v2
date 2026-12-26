import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseConfig } from '@/lib/supabase/config';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({request});
  response.headers.set('Cache-Control','private, no-store');
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return response;
  const {url,key} = supabaseConfig();
  const supabase = createServerClient(url,key,{cookies:{
    getAll: () => request.cookies.getAll(),
    setAll(values) {
      values.forEach(({name,value}) => request.cookies.set(name,value));
      response = NextResponse.next({request});
      values.forEach(({name,value,options}) => response.cookies.set(name,value,options));
    },
  }});
  // Refresh only; every protected page and mutation checks the authenticated user independently.
  await supabase.auth.getClaims();
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
export const config = { matcher: ['/','/saved/:path*','/host/:path*','/my-plans/:path*','/safety/:path*','/beta/:path*','/admin/:path*','/chat/:path*','/inbox/:path*','/api/communication/:path*','/api/venues/:path*','/account/:path*','/api/account/:path*','/login','/register','/forgot-password','/verify-email','/reset-password','/onboarding/:path*','/explore/:path*','/profile/:path*','/auth/:path*'] };
