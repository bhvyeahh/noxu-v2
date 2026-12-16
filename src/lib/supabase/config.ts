export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !key.startsWith('sb_publishable_')) throw new Error('Set your Supabase project URL and publishable key in .env.local.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.supabase.co')) throw new Error('Use your hosted Supabase HTTPS URL.');
  return {url, key};
}
export function appOrigin() {
  const url = new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');
  const local = url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !local) throw new Error('Use an HTTPS application URL.');
  return url.origin;
}
