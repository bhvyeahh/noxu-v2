'use client';
import {useCallback} from 'react';
import {useRouter} from 'next/navigation';
import {useLiveRefresh} from './useLiveRefresh';
export function LivePageRefresh(){
 const router=useRouter();
 const refresh=useCallback(()=>router.refresh(),[router]);
 useLiveRefresh(refresh,['inbox','conversation','membership'],{fallbackMs:8000,liveMs:20000});
 return null;
}
