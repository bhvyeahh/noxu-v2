import Link from "next/link";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
async function checkConnection() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { ok: false, title: "Configuration needed", detail: "Add your project URL and publishable key to .env.local, then restart Next.js." };
  try {
    const base = new URL(url);
    if (base.protocol !== "https:" || !base.hostname.endsWith(".supabase.co") || !key.startsWith("sb_publishable_")) return { ok: false, title: "Check your values", detail: "Use the HTTPS hosted Supabase project URL and sb_publishable_ key, not the secret or legacy service-role key." };
    const response = await fetch(new URL("/rest/v1/rpc/noxu_day1_health", base), {method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: "{}", cache: "no-store", signal: AbortSignal.timeout(8000)});
    if (response.ok && await response.json() === "noxu-day1-ok") {
      const migration = await fetch(new URL("/rest/v1/rpc/noxu_day3_health", base), {method: "POST", headers: {apikey: key, "Content-Type": "application/json"}, body: "{}", cache: "no-store", signal: AbortSignal.timeout(8000)});
      if (migration.ok && await migration.json() === "noxu-day3-ok") {
        const day4 = await fetch(new URL("/rest/v1/rpc/noxu_day4_health",base),{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",cache:"no-store",signal:AbortSignal.timeout(8000)});
        if(day4.ok && await day4.json()==="noxu-day4-ok") return {ok:true,title:"Supabase connected · Day 4 migration detected",detail:"All three health markers are present. Test discovery and bookmark policies separately."};
        return {ok:true,title:"Supabase connected · Day 4 migration pending",detail:"Run supabase/migrations/20261216_day4.sql."};
      }
      return {ok:true,title:"Supabase connected · Day 3 migration pending",detail:"Day 1 is connected. Run supabase/migrations/20261216_day3.sql in the SQL Editor."};
    }
    return {ok: false, title: "Connection not verified", detail: `HTTP ${response.status}. Check the project URL, publishable key, Data API and Day 1 SQL script.`};
  } catch { return {ok: false, title: "Connection unavailable", detail: "Check your internet connection and Supabase project status."}; }
}
export default async function SetupPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const result = await checkConnection();
  return <main className="setup"><Link className="wordmark" href="/">noxu<span>.</span></Link><h1>Development setup.</h1><p>Day 1, Day 3 and Day 4 connectivity check. This page is available only in development mode.</p><div className={`status ${result.ok ? "ok" : "error"}`} role="status"><strong>{result.title}</strong><p>{result.detail}</p></div><p>1. Create your Supabase development project.<br/>2. Run the SQL in <code>supabase/day1-health.sql</code>.<br/>3. Copy <code>.env.example</code> to <code>.env.local</code> and fill in the two public values.<br/>4. Run the Day 3 migration and configure Auth using DAY-03-INSTALL.md.<br/>5. Run the Day 4 migration.<br/>6. Restart the dev server, then refresh this page.</p><Link href="/">Back to the concept preview</Link></main>;
}
