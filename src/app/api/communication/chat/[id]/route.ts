import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {uuidValid} from '@/lib/plans';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0'};
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!uuidValid(id))return NextResponse.json({error:'Not found'},{status:404,headers});
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user||!user.email_confirmed_at||user.is_anonymous)return NextResponse.json({error:'Session expired'},{status:401,headers});
 const {data,error}=await supabase.rpc('noxu_chat_snapshot',{p_id:id});
 if(error)return NextResponse.json({error:error.code==='42501'?'Conversation unavailable':'Cannot refresh chat'},{status:error.code==='42501'?403:500,headers});
 return NextResponse.json(data,{headers});
}
