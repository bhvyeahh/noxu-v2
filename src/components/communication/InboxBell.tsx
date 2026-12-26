'use client';
import Link from 'next/link';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useLiveRefresh} from './useLiveRefresh';
export function InboxBell({active=false}:{active?:boolean}){
 const [count,setCount]=useState<number|null>(null);
 const alive=useRef(true),controller=useRef<AbortController|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort();};},[]);
 const refresh=useCallback(async()=>{
  const pending=new AbortController();controller.current=pending;
  try{
   const r=await fetch('/api/communication/inbox',{cache:'no-store',signal:AbortSignal.any([pending.signal,AbortSignal.timeout(10000)])});
   if(!alive.current||pending.signal.aborted)return;
   if(r.ok){const data=await r.json();if(alive.current&&!pending.signal.aborted)setCount(typeof data.count==='number'?data.count:null);}
   else if(r.status===401||r.status===403)setCount(null);
  }catch{/* preserve last known count during a temporary network failure */}
  finally{if(controller.current===pending)controller.current=null;}
 },[]);
 useLiveRefresh(refresh,['inbox','conversation','membership']);
 return <Link href="/inbox" className="inbox-bell" aria-label={count&&count>0?`Notifications, ${count} unread`:'Notifications'} aria-current={active?'page':undefined}><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>{count!==null&&count>0&&<span className="inbox-count">{count>99?'99+':count}</span>}</Link>;
}
