import Link from 'next/link';
import { AuthShell } from '@/components/account/AuthShell';
import { ActionForm } from '@/components/account/ActionForm';
import { confirmEmail } from '@/app/auth/actions';
export default async function ConfirmPage({searchParams}:{searchParams:Promise<{token_hash?:string;type?:string}>}){
 const {token_hash,type}=await searchParams;
 const valid=typeof token_hash==='string'&&token_hash.length>0&&token_hash.length<=512&&(type==='email'||type==='recovery');
 return <AuthShell eyebrow={type==='recovery'?'Account recovery':'Email verification'} title={valid?'You’re almost there.':'Link not available.'} description={valid?'Continue to finish this request.':'Request a fresh link to continue.'} footer={<Link href={type==='recovery'?'/forgot-password':'/verify-email'}>Request a new email</Link>}>
   {valid&&<ActionForm action={confirmEmail} label={type==='recovery'?'Continue to reset password':'Verify my email'}><input type="hidden" name="token_hash" value={token_hash}/><input type="hidden" name="type" value={type}/></ActionForm>}
 </AuthShell>;
}
