import { redirect } from 'next/navigation';
import { getOptionalAccount } from '@/lib/session';
import Link from 'next/link';
import { AuthShell,EmailField,PasswordField } from '@/components/account/AuthShell';
import { ActionForm } from '@/components/account/ActionForm';
import { GoogleOption } from '@/components/account/GoogleOption';
import { login } from '@/app/auth/actions';
export default async function LoginPage({searchParams}:{searchParams:Promise<{reset?:string;callback?:string}>}){
 const account=await getOptionalAccount();
 if(account) redirect(account.destination);
 const query=await searchParams;
 return <AuthShell eyebrow="Welcome back" title="Ready to go out?" description="Log in to your Noxu account." footer={<p>New here? <Link href="/register">Create an account</Link></p>}>
   {query.reset==='1'&&<p className="form-alert success" role="status">Password changed. Log in with your new password.</p>}
   {query.callback==='failed'&&<p className="form-alert error" role="alert">Sign-in could not finish. Please try again.</p>}
   <ActionForm action={login} label="Log in" pendingLabel="Logging in…"><EmailField/><PasswordField/><div className="form-link-row"><Link href="/verify-email">Verify email</Link><Link href="/forgot-password">Forgot password?</Link></div></ActionForm><GoogleOption/>
 </AuthShell>;
}
