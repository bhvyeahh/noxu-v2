export const CITIES = ['Chandigarh','Mohali','Panchkula','Kharar'] as const;
export const INTERESTS = ['Coffee & food','Movies','Badminton','Cricket','Board games','Gaming','Photography','Music','Fitness','Walks & outdoors','Art & culture','Weekend outings'] as const;
export const AVAILABILITY = ['Weekday mornings','Weekday evenings','Weekend mornings','Weekend evenings','Flexible'] as const;
export type Profile = {id:string; display_name:string; date_of_birth:string; city:string; bio:string; interests:string[]; availability:string[]; created_at:string; updated_at:string};
export type ActionState = {error?:string; success?:string};
export const INITIAL_STATE: ActionState = {};
export function textValue(form: FormData, name: string) { const value = form.get(name); return typeof value === 'string' ? value.trim() : ''; }
export function passwordValue(form:FormData,name='password'){const value=form.get(name);return typeof value==='string'?value:'';}
export function emailValue(form:FormData){return textValue(form,'email').toLowerCase();}
export function validEmail(email:string){return email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);}
export function validPassword(password:string){return password.length>=10 && new TextEncoder().encode(password).length<=72;}
export function ageAtLeast18(value:string, now=new Date()) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const birth=new Date(`${value}T00:00:00Z`);
  if(Number.isNaN(birth.getTime())||birth.toISOString().slice(0,10)!==value||birth.getUTCFullYear()<1900) return false;
  let age=now.getUTCFullYear()-birth.getUTCFullYear();
  if(now.getUTCMonth()<birth.getUTCMonth()||(now.getUTCMonth()===birth.getUTCMonth()&&now.getUTCDate()<birth.getUTCDate())) age--;
  return age>=18;
}
export function readProfile(form:FormData) {
  const display_name=textValue(form,'display_name'),date_of_birth=textValue(form,'date_of_birth'),city=textValue(form,'city'),bio=textValue(form,'bio');
  const interests=[...new Set(form.getAll('interests').filter((v):v is string=>typeof v==='string'))];
  const availability=[...new Set(form.getAll('availability').filter((v):v is string=>typeof v==='string'))];
  if(display_name.length<2||display_name.length>50) return {error:'Enter a name between 2 and 50 characters.'} as const;
  if(/https?:\/\/|www\.|@|[0-9][0-9 ()+.-]{8,}[0-9]/i.test(display_name)||Array.from(display_name).some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127)) return {error:'Use your name, without links or contact details.'} as const;
  if(!ageAtLeast18(date_of_birth)) return {error:'Noxu is for adults aged 18 or older. Enter a valid date of birth.'} as const;
  if(!(CITIES as readonly string[]).includes(city)) return {error:'Choose a Tri-City location.'} as const;
  if(bio.length>240) return {error:'Keep your bio under 240 characters.'} as const;
  if(interests.length<1||interests.length>6||!interests.every(i=>(INTERESTS as readonly string[]).includes(i))) return {error:'Choose between 1 and 6 interests.'} as const;
  if(availability.length>5||!availability.every(i=>(AVAILABILITY as readonly string[]).includes(i))) return {error:'Choose valid availability preferences.'} as const;
  return {data:{display_name,date_of_birth,city,bio,interests,availability}} as const;
}
