import Link from 'next/link';
import { AuthShell,EmailField } from '@/components/account/AuthShell';
import { ActionForm } from '@/components/account/ActionForm';
import { requestReset } from '@/app/auth/actions';
export default function ForgotPage(){return <AuthShell eyebrow="Account recovery" title="Forgot your password?" description="Enter the email you use for Noxu. We’ll send a recovery link if the account exists." footer={<Link href="/login">Back to login</Link>}><ActionForm action={requestReset} label="Send reset link" pendingLabel="Sending…"><EmailField/></ActionForm></AuthShell>;}
