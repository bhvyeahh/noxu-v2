import {PauseNotice} from '@/components/launch/PauseNotice';
import Link from 'next/link';
import {requireBeta,getPilotStatus} from '@/lib/session';
import {defaultFields,dateBounds} from '@/lib/hosting';
import {DiscoveryShell} from '@/components/discovery/DiscoveryShell';
import {HostForm} from '@/components/hosting/HostForm';

export default async function NewPlanPage(){
  const {profile,supabase}=await requireBeta();
  const now=new Date();
  const pilot=await getPilotStatus(supabase);
 return <DiscoveryShell name={profile.display_name} active="host"><PauseNotice paused={pilot.activity_paused}/><Link className="detail-back" href="/host">← Hosting</Link><header className="host-heading"><h1>Make a plan.</h1><p>Pick something you want to do. Invite the city.</p></header><HostForm paused={pilot.activity_paused} initial={defaultFields(profile.city,now)} bounds={dateBounds(now)}/></DiscoveryShell>;
}
