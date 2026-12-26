import {NextRequest,NextResponse} from 'next/server';
import {appOrigin} from '@/lib/supabase/config';
import {createClient} from '@/lib/supabase/server';
import {CITIES} from '@/lib/account';
import {contactPattern} from '@/lib/safety';
import {parsePlaces,providerUrl,type VenueSearchResult,type PublicVenue} from '@/lib/venues';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0'};
export async function GET(request:NextRequest){return search(request.nextUrl.searchParams.get('q')??'',request.nextUrl.searchParams.get('city')??'',false);}
export async function POST(request:NextRequest){
 if(request.headers.get('origin')!==appOrigin()||request.headers.get('sec-fetch-site')==='cross-site'||!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:'Invalid request origin.'},{status:403,headers});
 let body:unknown;try{
  const reader=request.body?.getReader();if(!reader)throw new Error('missing body');
  const decoder=new TextDecoder();let raw='',bytes=0;
  for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1024){await reader.cancel();throw new Error('body too large');}raw+=decoder.decode(value,{stream:true});}
  body=JSON.parse(raw+decoder.decode());
 }catch{return NextResponse.json({error:'Invalid request.'},{status:400,headers});}
 if(!body||typeof body!=='object'||!('q' in body)||!('city' in body)||typeof body.q!=='string'||typeof body.city!=='string')return NextResponse.json({error:'Invalid request.'},{status:400,headers});
 return search(body.q,body.city,true);
}
async function search(query:string,city:string,maps:boolean){
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user||!user.email_confirmed_at||user.is_anonymous)return NextResponse.json({error:'Sign in again.'},{status:401,headers});
 const q=query.trim();
 if(q.length<2||q.length>100||contactPattern.test(q)||!(CITIES as readonly string[]).includes(city))return NextResponse.json({error:'Enter the public place name and choose a city.'},{status:400,headers});
 const {data,error}=await supabase.rpc('noxu_venue_search',{p_query:q,p_city:city});
 if(error)return NextResponse.json({error:'Place search is unavailable. You can still enter a public place.'},{status:error.code==='42501'?403:503,headers});
 const result:VenueSearchResult={saved:(data??[]) as PublicVenue[],suggestions:[],provider:'skipped'};
 if(!maps)return NextResponse.json(result,{headers});
 const key=process.env.GEOAPIFY_API_KEY;
 if(!key){result.provider='not_configured';return NextResponse.json(result,{headers});}
 if(q.length<3){result.provider='skipped';return NextResponse.json(result,{headers});}
 const quota=await supabase.rpc('noxu_venue_search_quota');
 if(quota.error||quota.data!==true){result.provider='limited';return NextResponse.json(result,{headers});}
 try{
  const response=await fetch(providerUrl(q),{headers:{'x-api-key':key},cache:'no-store',signal:AbortSignal.timeout(5500),redirect:'error'});
  if(!response.ok)throw new Error('place provider unavailable');
  result.suggestions=parsePlaces(await response.json(),city);result.provider='available';
 }catch{result.provider='unavailable';}
 return NextResponse.json(result,{headers});
}
