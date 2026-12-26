'use client';
import {createBrowserClient} from '@supabase/ssr';
import type {RealtimeChannel,Session,SupabaseClient} from '@supabase/supabase-js';
import {usePathname} from 'next/navigation';
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {supabaseConfig} from '@/lib/supabase/config';
import {needsRealtime,readRefreshScope,type RefreshScope,type RealtimeStatus} from '@/lib/realtime';

type Listener=(scope:RefreshScope)=>void;
type LiveContext={status:RealtimeStatus;subscribe:(listener:Listener)=>()=>void;typing:(planId:string,active:boolean)=>Promise<boolean>};
const Context=createContext<LiveContext>({status:'fallback',subscribe:()=>()=>{},typing:async()=>false});
export const useRealtime=()=>useContext(Context);

export function RealtimeProvider({children}:{children:ReactNode}){
 const active=needsRealtime(usePathname()??'');
 const [status,setStatus]=useState<RealtimeStatus>('connecting');
 const listeners=useRef(new Set<Listener>());
 const clientRef=useRef<SupabaseClient|null>(null);
 const publish=useCallback((scope:RefreshScope)=>{for(const listener of listeners.current)listener(scope);},[]);
 const subscribe=useCallback((listener:Listener)=>{listeners.current.add(listener);return ()=>{listeners.current.delete(listener);};},[]);
 const typing=useCallback(async(planId:string,isActive:boolean)=>{
  const client=clientRef.current;
  if(!client)return false;
  try{const {data,error}=await client.rpc('noxu_chat_typing',{p_id:planId,p_active:isActive}).abortSignal(AbortSignal.timeout(5000));return !error&&data===true;}catch{return false;}
 },[]);
 useEffect(()=>{
  if(!active)return;
  let alive=true,channel:RealtimeChannel|null=null,userId:string|null=null;
  let queue=Promise.resolve();
  let generation=0;
  let client:SupabaseClient;
  try{const {url,key}=supabaseConfig();client=createBrowserClient(url,key,{isSingleton:false,auth:{detectSessionInUrl:false}});}
  catch{const timer=setTimeout(()=>setStatus('fallback'),0);return()=>clearTimeout(timer);}
  clientRef.current=client;
  const attach=(session:Session|null)=>{
   const uid=session?.user?.id??null;
   const currentGeneration=++generation;
   queue=queue.then(async()=>{
    if(!alive||currentGeneration!==generation)return;
    if(uid===userId&&channel)return;
    if(channel){const previous=channel;channel=null;await client.removeChannel(previous);}
    if(!alive||currentGeneration!==generation)return;
    userId=uid;
    if(!uid){setStatus('fallback');publish('reconnect');return;}
    setStatus('connecting');
    // Auth JWT is maintained by supabase-js on INITIAL_SESSION / TOKEN_REFRESHED.
    // The topic alone grants nothing; the database RLS compares to auth.uid().
    const next=client.channel('noxu:user:'+uid,{config:{private:true,broadcast:{self:false}}});
    channel=next;
    next.on('broadcast',{event:'noxu_refresh'},({payload})=>{
     if(!alive||channel!==next)return;
     const scope=readRefreshScope(payload);if(scope)publish(scope);
    }).subscribe(state=>{
     if(!alive||channel!==next)return;
     if(state==='SUBSCRIBED'){setStatus('live');publish('reconnect');}
     else if(state==='CHANNEL_ERROR'||state==='TIMED_OUT'||state==='CLOSED')setStatus('fallback');
    });
   }).catch(()=>{if(alive)setStatus('fallback');});
  };
  // Don't await Supabase calls inside the Auth callback (which may hold its lock).
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
   if(alive)attach(session);
  });
  const timer=setTimeout(()=>{if(alive&&!channel)setStatus('fallback');},3500);
  return()=>{
   alive=false;generation++;clearTimeout(timer);subscription.unsubscribe();
   if(clientRef.current===client)clientRef.current=null;
   if(channel)void client.removeChannel(channel).catch(()=>{});
   client.realtime.disconnect();client.auth.stopAutoRefresh();
  };
 },[active,publish]);
 const value=useMemo(()=>({status:active?status:'fallback' as const,subscribe,typing}),[active,status,subscribe,typing]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
