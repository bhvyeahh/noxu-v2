export const CONSENT_VERSION='beta-v1';
export const RULES=[
 'Meet only at the agreed staffed public venue, in a group of at least three.',
 'Arrive sober. Respect personal boundaries; no harassment or unwanted advances.',
 'No pressure to share numbers, money, private addresses or live locations.',
 'Anyone can leave without penalty. Do not continue a meetup as a one-to-one plan.'
];
export const REPORT_CATEGORIES=[
 ['harassment','Harassment or bullying'],['sexual_advances','Unwanted sexual advances'],['intoxication','Intoxication or aggressive conduct'],['threats','Threats or immediate safety concerns'],['impersonation','Impersonation'],['unsafe_venue','Unsafe or changed venue'],['other','Other concern']
] as const;
export const contactPattern=/https?:\/\/|www\.|[\w.%+-]+@[\w.-]+\.[a-z]{2,}|[0-9][0-9 ()+.-]{8,}[0-9]/i;
export type Venue={id:string;name:string;city:string;locality:string;address:string};
export type BetaStatus={state:'pending'|'approved'|'restricted';photo_present:boolean;is_admin:boolean};
export type RequestState='pending'|'accepted'|'rejected'|'withdrawn'|'removed'|'cancelled';
export type Participation={venue_name:string;venue_address:string;confirmed:number;request_state:RequestState|null;is_host:boolean;ready:boolean};
export type RequestRow={request_id:string;display_name:string;introduction:string;state:RequestState;requested_at:string};
export type MyRequest={plan_id:string;title:string;category:string;starts_at:string;duration_minutes:number;city:string;locality:string;state:RequestState;plan_status:string;confirmed:number;capacity:number;ready:boolean};
export type Meetup={plan_id:string;title:string;starts_at:string;duration_minutes:number;status:string;capacity:number;confirmed:number;ready:boolean;venue_name:string|null;venue_address:string|null;host_name:string;is_host:boolean;check_in:'arrived'|'left'|null};
export type SafetyTarget={request_id:string;display_name:string;state:RequestState};
export type StaffMember={user_id:string;display_name:string;email:string;photo_present:boolean;verified:boolean;state:string};
export type StaffReport={id:string;plan_title:string|null;category:string;details:string;state:string;created_at:string;reporter_name:string|null;subject_name:string|null;subject_id:string|null;review_note:string|null;reported_venue_name?:string|null;reported_venue_address?:string|null};
export function requestLabel(state:RequestState,planStatus?:string,starts?:string,now=new Date()){
 if(planStatus==='cancelled'&&(state==='accepted'||state==='pending'||state==='cancelled'))return 'Plan cancelled';
 if(state==='pending'&&starts&&new Date(starts)<=now)return 'Request expired';
 return ({pending:'Awaiting host',accepted:'Accepted',rejected:'Not accepted',withdrawn:'Withdrawn',removed:'Participation ended',cancelled:'Plan cancelled'})[state];
}
export function reportLabel(category:string){return REPORT_CATEGORIES.find(c=>c[0]===category)?.[1]??'Other concern';}
export function betaError(message:string) {
 const errors:Record<string,string>={
  pilot_paused:'New meetup activity is paused. You can still cancel, leave and use safety features.',
  staff_protected:'This is a staff account. The project owner must manage its staff role first.',
  beta_required:'Complete your email-confirmed adult profile and upload a photo, or check your account access.',
 profile_required:'Complete your email-confirmed adult profile first.',
 profile_photo_required:'A confirmed email, adult age declaration and uploaded photo are required.',
 staff_required:'Staff access is required.',
 plan_unavailable:'This plan is no longer available to your account.',
 request_unavailable:'This request is no longer eligible for approval.',
 request_exists:'You already requested this plan. A closed request cannot be reopened.',
 request_closed:'This request is already closed.',
 plan_full:'The group is full. No additional seat can be approved.',
 request_limit:'You have reached the beta request limit. Try again later.',
 group_rules:'The beta supports groups of 3–6 and durations of 15–180 minutes.',
 venue_required:'Choose or enter a named public venue before publishing.',
 invalid_venue:'Enter a real staffed public place: name, type, locality and public address. No private locations or contact details.',
 venue_unavailable:'This place is unavailable. Choose a different public venue.',
 venue_limit:'You can add up to five new places in 24 hours. Search for an existing place or try again tomorrow.',
 public_venue_consent:'Confirm that the venue is staffed, public and suitable before saving it.',
 feedback_unavailable:'Feedback is available after an attended meetup for 14 days.',
 invalid_feedback:'Select a rating and answer all three questions.',
 feedback_submitted:'Feedback has already been submitted.',
 invalid_appeal:'Explain your appeal in 10–1,000 characters.',
 appeal_unavailable:'There is no current restriction to appeal.',
 appeal_exists:'An appeal has already been submitted for this restriction.',
 appeal_closed:'This appeal was already reviewed.',
 venue_review_required:'Confirm that staff reviewed this venue before listing it.',
 consent_required:'Please agree to the meetup rules first.',
 daytime_only:'Meetups must start at or after 8 AM and finish by 9 PM IST.',
 no_contacts:'Remove links, phone numbers or email addresses from public text.',
 plan_has_requests:'This plan has active requests. Cancel and recreate it instead of changing agreed details.',
 invalid_report:'Choose a report category and describe what happened in 5–1,500 characters.',
 report_limit:'Report limit reached. Contact the beta organizer directly for assistance.',
 checkin_unavailable:'Check-in is not available at this time. Check your group status and meeting time.',
 invalid_review:'Enter a review note of 3–500 characters.',
 report_closed:'This report is already closed.',
 invalid_access:'Select a valid member and access status.',
 };
 return errors[message]??'Could not complete this action. Refresh and try again.';
}
export function checkinWindow(m:Pick<Meetup,'starts_at'|'duration_minutes'>,now=new Date()){
 const start=new Date(m.starts_at).getTime(),end=start+m.duration_minutes*60000;
 return now.getTime()>=start-30*60000&&now.getTime()<=end+120*60000;
}
