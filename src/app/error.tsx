'use client';
import Link from 'next/link';
export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}){return <main className="setup"><Link className="wordmark" href="/">noxu<span>.</span></Link><h1>Something didn’t load.</h1><p>Check your connection and try again. If you recently updated Noxu, make sure the latest SQL migration has run in Supabase.</p><button className="primary-button" onClick={reset}>Try again</button><p><Link href="/">Back to home</Link></p></main>;}
