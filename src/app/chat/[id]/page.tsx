import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireBeta} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {uuidValid} from '@/lib/plans';
import type {ChatSnapshot} from '@/lib/communication';
import {ChatRoomView} from '@/components/communication/ChatRoomView';
export default async function RoomPage({params}:{params:Promise<{id:string}>}){
 const {supabase,profile}=await requireBeta(),{id}=await params;if(!uuidValid(id))notFound();
 const {data,error}=await supabase.rpc('noxu_chat_snapshot',{p_id:id});
 if(error?.code==='42501')notFound();if(error||!data)throw new Error('Could not load your group conversation.');
 return <DiscoveryShell active="chat" chatRoom name={profile.display_name}><Link href="/chat" className="detail-back">← Messages</Link><ChatRoomView key={id} initial={data as ChatSnapshot}/></DiscoveryShell>;
}
