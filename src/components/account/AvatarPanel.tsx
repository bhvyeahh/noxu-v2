import { uploadAvatar,removeAvatar } from '@/app/profile/actions';
import { ActionForm } from './ActionForm';
export function AvatarPanel({avatar,name}:{avatar:string|null;name:string}){return <section className="avatar-panel"><div className="avatar-heading">
  <div className="profile-avatar">{avatar?/* Signed owner-only URL: deliberately avoid Next's shared image optimization cache. */
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatar} alt="Your profile photo" width={84} height={84} referrerPolicy="no-referrer"/>:<span>{name.trim().charAt(0).toUpperCase()||'N'}</span>}</div><div><h2>Profile photo</h2><p>Optional for now. Visible only to you in this build.</p></div></div>
  <ActionForm action={uploadAvatar} label="Save photo" pendingLabel="Uploading…" secondary><label className="account-field">Choose a photo<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" required/></label><p className="field-note">JPEG, PNG or WebP · up to 2 MB.</p></ActionForm>{avatar&&<ActionForm action={removeAvatar} label="Remove photo" secondary/>}
</section>;}
