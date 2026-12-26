import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireStaff} from '@/lib/session';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {formatDate,uuidValid} from '@/lib/plans';
import type {Evidence} from '@/lib/communication';
export default async function EvidencePage({params}:{params:Promise<{id:string}>}){
 const {supabase,profile}=await requireStaff(),{id}=await params;if(!uuidValid(id))notFound();
 const {data,error}=await supabase.rpc('noxu_staff_evidence',{p_report:id});const evidence=(data??[]) as Evidence[];
 return <DiscoveryShell active="safety" name={profile.display_name}><Link className="detail-back" href="/admin?tab=reports">← Reports</Link><header className="host-heading"><h1>Message evidence.</h1><p>Confidential content submitted as part of this report. Do not share it with other members.</p></header><article className="account-panel">{error?<p className="form-alert error">Could not load evidence.</p>:evidence.length?evidence.map(m=><div className="admin-evidence" key={m.id}><strong>{m.author_name}</strong><p className="field-note">{formatDate(m.message_at)}</p><blockquote>{m.body}</blockquote></div>):<p>No message evidence is attached, or the evidence retention window has expired.</p>}<p className="field-note">Only directly reported messages or recent messages explicitly attached to a plan report are retained as evidence. An allegation is not a proven finding.</p></article></DiscoveryShell>;
}
