import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0'};
export async function GET(){
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user||!user.email_confirmed_at||user.is_anonymous)return NextResponse.json({error:'Session expired'},{status:401,headers});
 const {data,error}=await supabase.rpc('noxu_inbox_count');
 if (error) {
  console.error("Noxu inbox error:", error.code, error.message);

  return NextResponse.json(
    { error: "Cannot refresh inbox" },
    { status: 500, headers }
  );
}
 return NextResponse.json({count:typeof data==='number'?data:0},{headers});
}
