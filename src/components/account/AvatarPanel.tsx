import { uploadAvatar,removeAvatar } from '@/app/profile/actions';
import { ActionForm } from './ActionForm';
export function AvatarPanel({avatar,name,continueExplore=false}:{avatar:string|null;name:string;continueExplore?:boolean}){return <section className="avatar-panel"><div className="avatar-heading">
  <div className="profile-avatar">{avatar?/* Signed owner-only URL: deliberately avoid Next's shared image optimization cache. */
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatar} alt="Your profile photo" width={84} height={84} referrerPolicy="no-referrer"/>:<span>{name.trim().charAt(0).toUpperCase()||'N'}</span>}</div><div><h2>Profile photo</h2><p>Required for participation. The original photo is private to your account.</p></div></div>
  <ActionForm action={uploadAvatar} label={continueExplore?"Save photo & continue":"Save photo"} pendingLabel="Uploading…" secondary>{continueExplore&&<input type="hidden" name="continue_explore" value="yes"/>}<label className="account-field">Choose a photo<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required/></label><p className="field-note">JPEG, PNG or WebP · up to 2 MB.</p></ActionForm>{avatar&&<ActionForm action={removeAvatar} label="Remove photo" secondary/>}
</section>;}
