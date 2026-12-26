import { redirect } from 'next/navigation';
import { getOptionalAccount } from '@/lib/session';
import Link from 'next/link';
import { AuthShell,EmailField,PasswordField } from '@/components/account/AuthShell';
import { ActionForm } from '@/components/account/ActionForm';
import { GoogleOption } from '@/components/account/GoogleOption';
import { register } from '@/app/auth/actions';
export default async function RegisterPage(){const account=await getOptionalAccount();if(account) redirect(account.destination);return <AuthShell eyebrow="The first step" title="Let’s get out there." description="Create your account. Noxu is for people aged 18 and above." footer={<p>Already have an account? <Link href="/login">Log in</Link></p>}><ActionForm action={register} label="Create account" pendingLabel="Creating account…"><EmailField/><PasswordField newPassword/><PasswordField newPassword confirm/><p className="field-note">We’ll send you an email to verify your address. Your email stays private.</p><p className="field-note">Read the <Link href="/privacy" className="inline-link">privacy notice</Link> and <Link href="/terms" className="inline-link">beta rules</Link> before creating an account.</p></ActionForm><GoogleOption/></AuthShell>;}
