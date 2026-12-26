export type ChatMode='waiting'|'open'|'read_only';
export type ChatRoom={plan_id:string;title:string;starts_at:string;mode:ChatMode;confirmed:number;capacity:number};
export type Message={id:string;body:string;created_at:string;sender_name:string;own:boolean};
export type ChatSnapshot=ChatRoom&{messages:Message[];typing_for_ms?:number};
export type InboxKind='request_new'|'request_accepted'|'request_rejected'|'request_ended'|'plan_cancelled'|'group_ready'|'chat'|'safety_report'|'report_update'|'appeal_new'|'appeal_update';
export type InboxItem={id:string;kind:InboxKind;plan_id:string|null;plan_title:string|null;created_at:string;read_at:string|null;chat_available:boolean};
export type Evidence={id:string;author_name:string;body:string;message_at:string};
export type Mutation={error?:string;success?:string};
export const INBOX_COPY:Record<InboxKind,{title:string;description:string}>={
 request_new:{title:'New join request',description:'Someone requested to join a plan you host.'},
 request_accepted:{title:'You’re in!',description:'Your host accepted your request. Check the group status.'},
 request_rejected:{title:'Request not accepted',description:'This join request is closed.'},
 request_ended:{title:'Participation updated',description:'A participation record has changed.'},
 plan_cancelled:{title:'Plan cancelled',description:'This meetup will not take place.'},
 group_ready:{title:'Your group is ready',description:'At least three people are confirmed. Group chat is available.'},
 chat:{title:'New group messages',description:'Open your group conversation to catch up.'},
 safety_report:{title:'Safety report received',description:'A confidential report needs staff review.'},
 report_update:{title:'Report status updated',description:'Check your confidential report history.'},
 appeal_new:{title:'Account appeal received',description:'A confidential appeal awaits staff review.'},
 appeal_update:{title:'Appeal decision available',description:'Check Account access for the confidential decision.'},
};
export function chatError(message:string){
 return ({
  chat_unavailable:'This group conversation is no longer available to you.',
  invalid_message:'Enter a message between 1 and 600 characters.',
  no_contacts:'Please remove links, phone numbers or email addresses.',
  chat_rate_limit:'You’re sending messages too quickly. Please wait before trying again.',
  invalid_report:'Choose a category and add at least 5 characters about what happened.',
  report_limit:'Report evidence or daily limit reached. Contact the beta organizer directly.',
  report_closed:'This report is closed. Use the plan’s safety controls or contact the organizer.'
 } as Record<string,string>)[message]??'Could not complete this action. Please try again.';
}
export function chatTime(iso:string){return new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date(iso));}
export function chatDay(iso:string){return new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}).format(new Date(iso));}
export function modeLabel(mode:ChatMode){return mode==='open'?'Group chat':mode==='read_only'?'Read only':'Waiting for group';}
export function inboxHref(n:InboxItem){
 if(n.kind==='appeal_new')return '/admin?tab=appeals';
 if(n.kind==='appeal_update')return '/beta';
 if(n.kind==='safety_report')return '/admin?tab=reports';
 if(n.kind==='report_update')return '/safety';
 if(n.kind==='request_new')return n.plan_id?'/host/'+n.plan_id:'/host';
 if((n.kind==='chat'||n.kind==='group_ready')&&n.chat_available&&n.plan_id)return '/chat/'+n.plan_id;
 return n.plan_id?'/my-plans/'+n.plan_id:'/my-plans';
}
