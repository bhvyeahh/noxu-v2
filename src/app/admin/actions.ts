'use server';
import {revalidatePath} from 'next/cache';
import {requireStaff} from '@/lib/session';
import {textValue,type ActionState} from '@/lib/account';
import {uuidValid} from '@/lib/plans';
import {betaError} from '@/lib/safety';
function refresh(){for(const p of ['/admin','/beta','/host','/explore','/my-plans','/safety'])revalidatePath(p);}
export async function setAccess(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireStaff();const id=textValue(form,'user_id'),state=textValue(form,'state');
 if(!uuidValid(id)||!['approved','restricted'].includes(state)||textValue(form,'confirm')!=='yes')return {error:'Confirm the access decision.'};
 const {error}=await supabase.rpc('noxu_staff_access',{p_user:id,p_state:state});if(error)return {error:betaError(error.message)};
 refresh();return {success:state==='approved'?'Restriction lifted. Eligibility checks still apply.':'Account restricted; affected active plans ended.'};
}
export async function disableReportedVenue(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireStaff(),id=textValue(form,'report_id'),note=textValue(form,'note');
 if(!uuidValid(id)||note.length<3||note.length>500||textValue(form,'confirm')!=='yes')return {error:'Confirm the venue decision and give a review note.'};
 const {error}=await supabase.rpc('noxu_staff_disable_reported_venue',{p_report:id,p_note:note});if(error)return {error:betaError(error.message)};
 refresh();return {success:'Reported venue disabled. Affected active plans ended.'};
}
export async function reviewReport(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireStaff();const id=textValue(form,'report_id'),state=textValue(form,'state'),note=textValue(form,'note');
 if(!uuidValid(id)||!['reviewing','closed'].includes(state)||note.length<3||note.length>500)return {error:betaError('invalid_review')};
 const {error}=await supabase.rpc('noxu_staff_review',{p_id:id,p_state:state,p_note:note,p_restrict:textValue(form,'restrict')==='yes'});
 if(error)return {error:betaError(error.message)};refresh();return {success:'Review recorded.'};
}
export async function decideAppeal(_:ActionState,form:FormData):Promise<ActionState>{
 const {supabase}=await requireStaff(),id=textValue(form,'appeal_id'),decision=textValue(form,'decision'),note=textValue(form,'note');
 if(!uuidValid(id)||!['restored','upheld'].includes(decision)||note.length<3||note.length>500||textValue(form,'confirm')!=='yes')return {error:'Confirm the decision and add a note for the member.'};
 const {data,error}=await supabase.rpc('noxu_staff_decide_appeal',{p_id:id,p_decision:decision,p_note:note});
 if(error)return {error:betaError(error.message)};
 refresh();return {success:data==='superseded'?'Closed: the restriction changed. No access changes made.':'Appeal decision recorded.'};
}
