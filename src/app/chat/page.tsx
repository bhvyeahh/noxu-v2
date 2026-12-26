import Link from 'next/link';
import {requireBeta} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {LivePageRefresh} from '@/components/communication/LivePageRefresh';
import {formatDate} from '@/lib/plans';
import {modeLabel,type ChatRoom} from '@/lib/communication';
export default async function ChatPage(){
 const {supabase,profile}=await requireBeta();
 const [roomsResult,unreadResult]=await Promise.all([supabase.rpc('noxu_chat_rooms'),supabase.rpc('noxu_chat_unread')]);
 const rooms=(roomsResult.data??[]) as ChatRoom[];
 const unread=new Set(((unreadResult.data??[]) as {plan_id:string}[]).map(r=>r.plan_id));
 return <DiscoveryShell active="chat" name={profile.display_name}><LivePageRefresh/><header className="host-heading"><h1>Messages.</h1><p>Chat with your confirmed groups.</p></header><section className="conversation-list" aria-label="Group conversations">{roomsResult.error?<p className="form-alert error">Could not load conversations. Try again.</p>:rooms.length?rooms.map(r=><Link className={'conversation-row'+(unread.has(r.plan_id)?' conversation-unread':'')} key={r.plan_id} href={`/chat/${r.plan_id}`}><span className="conversation-avatar" aria-hidden="true">{r.title.slice(0,1).toUpperCase()}</span><div><strong>{r.title}{unread.has(r.plan_id)&&<span className="conversation-unread-dot" aria-label="Unread messages"/>}</strong><p>{formatDate(r.starts_at)} · {r.confirmed}/{r.capacity} confirmed</p></div><span className={`conversation-state ${r.mode==='open'?'live':''}`}>{unread.has(r.plan_id)?'Unread':modeLabel(r.mode)}</span><span aria-hidden="true">→</span></Link>):<div className="discovery-empty"><h3>No group chats yet.</h3><p>Once a host accepts you, the conversation appears here. Chat opens when at least three people are confirmed.</p><Link href="/explore">Find a plan</Link></div>}</section>{unreadResult.error&&<p className="field-note">Unread status is temporarily unavailable.</p>}<p className="field-note chat-page-note">Text only. No direct messages, personal contact details, or media sharing. Chats close for sending two hours after the expected end, then disappear from your view after 24 hours.</p></DiscoveryShell>;
}
