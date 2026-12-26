'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState,useTransition} from 'react';
import {INBOX_COPY,inboxHref,type InboxItem} from '@/lib/communication';
import {formatDate} from '@/lib/plans';
import {markInboxRead} from '@/app/inbox/actions';
import {LivePageRefresh} from './LivePageRefresh';
export function InboxView({items,total}:{items:InboxItem[];total:number}){
 const router=useRouter();const [pending,startTransition]=useTransition(),[error,setError]=useState('');

 function mark(id:string|null,all:boolean,href?:string){setError('');startTransition(async()=>{try{const result=await markInboxRead(id,all);if(result.error){setError(result.error);return;}window.dispatchEvent(new Event('noxu-inbox-change'));if(href)router.push(href);else router.refresh();}catch{setError('Could not update inbox. Please try again.');}});}
 return <section className="inbox-list"><LivePageRefresh/><div className="inbox-toolbar"><p>{total?total+' unread':'You’re all caught up.'}</p>{total>0&&<button className="outline-button" type="button" disabled={pending} onClick={()=>mark(null,true)}>Mark all read</button>}</div>{error&&<p className="form-alert error">{error}</p>}
 {items.length?items.map(n=>{const copy=INBOX_COPY[n.kind];return <article className={`inbox-item ${n.read_at?'':'unread'}`} key={n.id}><span className="inbox-dot" aria-label={n.read_at?'Read':'Unread'}/><div><div className="inbox-item-main"><strong>{copy.title}</strong><time dateTime={n.created_at}>{formatDate(n.created_at)}</time></div>{n.plan_title&&<p className="inbox-plan-title">{n.plan_title}</p>}<p>{copy.description}</p></div>{n.read_at?<Link href={inboxHref(n)} className="outline-button">Open</Link>:<button type="button" className="outline-button" disabled={pending} onClick={()=>mark(n.id,false,inboxHref(n))}>Open</button>}</article>;}):<div className="discovery-empty"><h3>Nothing here yet.</h3><p>When your plans or group conversations change, you’ll see updates here.</p><Link href="/explore">Explore plans</Link></div>}<p className="field-note">In-app updates only. Noxu does not send push, SMS or emergency alerts.</p></section>;
}
