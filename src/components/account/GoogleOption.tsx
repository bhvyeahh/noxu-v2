import { googleLogin } from '@/app/auth/actions';
import { ActionForm } from './ActionForm';
export function GoogleOption(){if(process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED!=='true')return null;return <div className="google-option"><div className="auth-divider"><span>or</span></div><ActionForm action={googleLogin} secondary label="Continue with Google" pendingLabel="Opening Google…"/></div>;}
