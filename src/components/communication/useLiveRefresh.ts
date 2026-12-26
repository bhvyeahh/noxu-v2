'use client';
import {useCallback,useEffect,useRef} from 'react';
import {useRealtime} from './RealtimeProvider';
import type {RefreshScope} from '@/lib/realtime';

// Single-flight refresh with a trailing fetch if a hint arrives during the current read.
// Keep HTTP fallback even when subscribed (missed events, expiry, auth changes).
export function useLiveRefresh(refresh:()=>void|Promise<void>,scopes:readonly RefreshScope[],{fallbackMs=5000,liveMs=15000}:{fallbackMs?:number;liveMs?:number}={}){
 const {subscribe,status}=useRealtime();
 const enqueueRef=useRef<()=>void>(()=>{});
 const request=useCallback(()=>enqueueRef.current(),[]);
 const scopeKey=scopes.join(',');
 const statusRef=useRef(status);
 useEffect(()=>{statusRef.current=status;request();},[status,request]);
 useEffect(()=>{
  let alive=true,running=false,dirty=false,timer:ReturnType<typeof setTimeout>|undefined;
  const canRefresh=()=>alive&&document.visibilityState==='visible';
  const schedule=()=>{
   if(!canRefresh())return;
   dirty=true;
   if(running||timer!==undefined)return;
   timer=setTimeout(async()=>{
    timer=undefined;
    if(!canRefresh())return;
    running=true;dirty=false;
    try{await refresh();}catch{/* the consumer shows the appropriate error state */}
    finally{running=false;if(dirty&&alive)schedule();}
   },120);
  };
  enqueueRef.current=schedule;
  const unsubscribe=subscribe(scope=>{if(scope==='reconnect'||scopeKey.split(',').includes(scope))schedule();});
  let lastPoll=Date.now();
  const interval=setInterval(()=>{
   const now=Date.now(),period=statusRef.current==='live'?liveMs:fallbackMs;
   if(now-lastPoll>=period){lastPoll=now;schedule();}
  },1000);
  schedule();
  document.addEventListener('visibilitychange',schedule);window.addEventListener('focus',schedule);
  window.addEventListener('online',schedule);window.addEventListener('noxu-inbox-change',schedule);
  return()=>{
   alive=false;clearInterval(interval);if(timer!==undefined)clearTimeout(timer);unsubscribe();
   document.removeEventListener('visibilitychange',schedule);window.removeEventListener('focus',schedule);
   window.removeEventListener('online',schedule);window.removeEventListener('noxu-inbox-change',schedule);
   enqueueRef.current=()=>{};
  };
 },[refresh,subscribe,scopeKey,fallbackMs,liveMs]);
 return request;
}
