// A private Broadcast is only an invalidation hint, never a message or an identity.
export type RefreshScope='inbox'|'conversation'|'typing'|'membership'|'reconnect';
export type RealtimeStatus='connecting'|'live'|'fallback';
const scopes=['inbox','conversation','typing','membership'] as const;
export function readRefreshScope(payload:unknown):RefreshScope|null{
 if(!payload||typeof payload!=='object'||Array.isArray(payload))return null;
 const p=payload as Record<string,unknown>;
 if(Object.keys(p).length!==1||!scopes.some(s=>s===p.scope))return null;
 return p.scope as RefreshScope;
}
const protectedRoots=['/explore','/saved','/host','/my-plans','/safety','/beta','/admin','/chat','/inbox','/profile','/account'];
export function needsRealtime(path:string){return protectedRoots.some(root=>path===root||path.startsWith(root+'/'));}
export function typingMillis(value:unknown){return typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(6000,value)):0;}
