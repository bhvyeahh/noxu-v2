export function supabaseConfig(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key||!key.startsWith('sb_publishable_'))throw new Error('Set your Supabase project URL and publishable key in .env.local.');
 const parsed=new URL(url);
 if(parsed.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/i.test(parsed.hostname))||parsed.username||parsed.password||parsed.port||parsed.pathname!=='/'||parsed.search||parsed.hash)throw new Error('Use your hosted Supabase HTTPS project URL without any path.');
 return {url:parsed.origin,key};
}
export function appOrigin(){
 const url=new URL(process.env.NEXT_PUBLIC_APP_URL||'http://localhost:3000');
 const local=url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname);
 if((url.protocol!=='https:'&&!local)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw new Error('Use an HTTPS application origin (or local development URL).');
 return url.origin;
}
