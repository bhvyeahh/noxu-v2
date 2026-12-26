export type PilotStatus={invite_only:boolean;admitted:boolean;activity_paused:boolean;deletion_pending:boolean};
export type PilotInvite={id:string;hint:string;created_at:string;expires_at:string;redeemed_at:string|null;revoked_at:string|null};
export type PilotOverview={settings:{invite_only:boolean;activity_paused:boolean};eligible:number;admitted:number;active_invites:number;open_reports:number;privacy_requests:number;invites:PilotInvite[]};
export type PrivacyRequest={state:'pending'|'reviewing'|'withdrawn'|'declined';requested_at:string;updated_at:string;decision_note:string|null};
export function inviteState(i:PilotInvite,now=Date.now()){return i.redeemed_at?'Used':i.revoked_at?'Revoked':Date.parse(i.expires_at)<=now?'Expired':'Available';}
