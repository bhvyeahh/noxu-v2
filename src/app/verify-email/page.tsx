import Link from 'next/link';
import { AuthShell,EmailField } from '@/components/account/AuthShell';
import { ActionForm } from '@/components/account/ActionForm';
import { resendVerification } from '@/app/auth/actions';
export default function VerifyPage(){return <AuthShell eyebrow="Check your inbox" title="One more thing." description="Open the verification email from Noxu and confirm your address. If you didn’t receive it, request another below." footer={<p>Already verified? <Link href="/login">Log in</Link></p>}><ActionForm action={resendVerification} label="Resend verification email" pendingLabel="Sending…"><EmailField/></ActionForm></AuthShell>;}
