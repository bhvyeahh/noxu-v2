'use server';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {requireProfile,requireBeta} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
import {uuidValid} from '@/lib/plans';
import {betaError,CONSENT_VERSION,contactPattern,REPORT_CATEGORIES} from '@/lib/safety';

function refresh(id:string){
 for(const path of ['/explore','/saved','/host','/my-plans','/safety','/admin',`/host/${id}`,`/explore/${id}`,`/my-plans/${id}`])revalidatePath(path);
}
export async function joinPlan(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireBeta();const id=textValue(form,'plan_id'),intro=textValue(form,'intro');
 if(!uuidValid(id))return {error:'Invalid plan.'};
 if(textValue(form,'consent')!=='yes')return {error:betaError('consent_required')};
 if(intro.length>240||contactPattern.test(intro))return {error:'Keep your introduction under 240 characters without contact details.'};
 const {error}=await supabase.rpc('noxu_plan_join',{p_id:id,p_intro:intro,p_consent:CONSENT_VERSION});
 if(error)return {error:betaError(error.message)};refresh(id);redirect('/my-plans');
}
export async function decideRequest(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile();const id=textValue(form,'plan_id'),request=textValue(form,'request_id'),decision=textValue(form,'decision');
 if(!uuidValid(id)||!uuidValid(request)||!['accept','reject','remove'].includes(decision))return {error:'Invalid request.'};
 if(decision!=='accept'&&textValue(form,'confirm')!=='yes')return {error:'Confirm this action first.'};
 const {error}=await supabase.rpc('noxu_request_decide',{p_id:id,p_request:request,p_decision:decision});
 if(error)return {error:betaError(error.message)};refresh(id);return {success:decision==='accept'?'Request accepted.':'Request closed.'};
}
export async function leavePlan(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile();const id=textValue(form,'plan_id');
 if(!uuidValid(id)||textValue(form,'confirm')!=='yes')return {error:'Confirm leaving this plan.'};
 const {error}=await supabase.rpc('noxu_request_leave',{p_id:id});if(error)return {error:betaError(error.message)};
 refresh(id);redirect('/my-plans');
}
export async function checkIn(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireBeta();const id=textValue(form,'plan_id'),state=textValue(form,'state');
 if(!uuidValid(id)||!['arrived','left'].includes(state))return {error:'Invalid check-in.'};
 const {error}=await supabase.rpc('noxu_check_in',{p_id:id,p_state:state});if(error)return {error:betaError(error.message)};
 refresh(id);return {success:state==='arrived'?'Arrival recorded.':'Exit recorded. No alert was sent.'};
}
export async function safetyAction(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile();const id=textValue(form,'plan_id'),member=textValue(form,'member_id'),intent=textValue(form,'intent');
 if(!uuidValid(id)||(member&&!uuidValid(member)))return {error:'Invalid plan or participant.'};
 const category=textValue(form,'category'),details=textValue(form,'details');
 if(intent!=='block'&&intent!=='report')return {error:'Choose report or block.'};
 if(intent==='report'&&(!REPORT_CATEGORIES.some(c=>c[0]===category)||details.length<5||details.length>1500))return {error:betaError('invalid_report')};
 if(intent==='block'&&textValue(form,'confirm')!=='yes')return {error:'Confirm blocking this member.'};
 const action=intent==='report'?(textValue(form,'also_block')==='yes'?'report_block':'report'):'block';
 const includeMessages=intent==='report'&&textValue(form,'chat_evidence')==='yes';
 const {error}=includeMessages?await supabase.rpc('noxu_plan_report_with_messages',{p_plan_id:id,p_member_id:member||null,p_category:category,p_details:details,p_block:action==='report_block'}):await supabase.rpc('noxu_safety_action',{p_plan_id:id,p_member_id:member||null,p_action:action,p_category:intent==='report'?category:null,p_details:intent==='report'?details:null});
 if(error)return {error:betaError(error.message)};
 refresh(id);
 if(action!=='report')redirect('/safety?updated=1');
 return {success:'Report submitted privately. Staff review is not an emergency response.'};
}
export async function unblockMember(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireProfile();const id=textValue(form,'block_id');
 if(!uuidValid(id)||textValue(form,'confirm')!=='yes')return {error:'Confirm unblocking first.'};
 const {error}=await supabase.rpc('noxu_unblock',{p_id:id});if(error)return {error:betaError(error.message)};
 revalidatePath('/safety');revalidatePath('/explore');return {success:'Member unblocked. Previously closed requests stay closed.'};
}
