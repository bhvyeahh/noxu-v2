import Link from 'next/link';
import { AuthShell,PasswordField } from '@/components/account/AuthShell';
import { ActionForm } from '@/components/account/ActionForm';
import { updatePassword } from '@/app/auth/actions';
import { requireUser } from '@/lib/session';
export default async function ResetPage(){await requireUser();return <AuthShell eyebrow="Account recovery" title="A fresh start." description="Choose a new password. You’ll be signed out after it changes." footer={<Link href="/forgot-password">Request a fresh link</Link>}><ActionForm action={updatePassword} label="Change password" pendingLabel="Saving…"><PasswordField newPassword/><PasswordField newPassword confirm/></ActionForm></AuthShell>;}
