import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff'};
export async function GET(){
 try{
  const supabase=await createClient();const {data:{user},error}=await supabase.auth.getUser();
  if(error||!user||!user.email_confirmed_at||user.is_anonymous)return NextResponse.json({error:'Sign in to your confirmed account.'},{status:401,headers});
  const result=await supabase.rpc('noxu_account_export');
  if(result.error||!result.data)return NextResponse.json({error:'Export unavailable. Check your profile or try again.'},{status:result.error?.code==='42501'?403:503,headers});
  return new NextResponse(JSON.stringify(result.data,null,2),{headers:{...headers,'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="noxu-account-data.json"'}});
 }catch{return NextResponse.json({error:'Could not export your data. Try again.'},{status:503,headers});}
}
