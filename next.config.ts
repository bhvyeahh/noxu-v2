import type {NextConfig} from 'next';
const dev=process.env.NODE_ENV!=='production';
let authOrigin='';
try{const u=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??'');if(u.protocol==='https:'&&/^[a-z0-9-]+\.supabase\.co$/i.test(u.hostname)&&!u.username&&!u.password&&!u.port)authOrigin=u.origin;}catch{}
const csp=[
 "default-src 'self'",
 "script-src 'self' 'unsafe-inline'"+(dev?" 'unsafe-eval'":""),
 "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
 "font-src 'self' https://fonts.gstatic.com data:",
 "img-src 'self' data: blob: https://*.supabase.co",
 "connect-src 'self' https://*.supabase.co wss://*.supabase.co"+(dev?" ws: wss:":""),
 "object-src 'none'","base-uri 'self'","frame-ancestors 'none'","form-action 'self'"+(authOrigin?" "+authOrigin+" https://accounts.google.com":"")
].join('; ');
const nextConfig:NextConfig={
 devIndicators:false,
 poweredByHeader:false,
 experimental:{serverActions:{bodySizeLimit:'3mb'}},
 async headers(){return [{source:'/:path*',headers:[
 {key:'Referrer-Policy',value:'no-referrer'},
 {key:'X-Content-Type-Options',value:'nosniff'},
 {key:'X-Frame-Options',value:'DENY'},
 {key:'X-Robots-Tag',value:'noindex, nofollow'},
 {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=()'},
 {key:'Content-Security-Policy',value:csp},
 ...(!dev?[{key:'Strict-Transport-Security',value:'max-age=31536000'}]:[])
 ]}];}
};
export default nextConfig;
