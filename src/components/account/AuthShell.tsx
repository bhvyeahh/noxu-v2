import Link from 'next/link';
import type { ReactNode } from 'react';
export function AuthShell({eyebrow,title,description,children,footer}:{eyebrow:string;title:string;description:string;children:ReactNode;footer?:ReactNode}){
  return <main className="auth-layout">
    <section className="auth-main"><header className="auth-header"><Link href="/" className="wordmark" aria-label="Noxu home">noxu<span>.</span></Link><Link href="/" className="auth-home-link">Back to home</Link></header>
      <div className="auth-center"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="auth-description">{description}</p>{children}{footer&&<div className="auth-footer">{footer}</div>}</div>
      <footer className="auth-bottom">Chandigarh · Mohali · Panchkula · Kharar</footer>
    </section>
    <aside className="auth-art" aria-label="Noxu brand"><div className="auth-art-top"><span>NOXU / TRI-CITY</span><span>01 — REAL LIFE</span></div><div className="auth-art-body"><div className="auth-ticket"><span>THE GOOD KIND OF PLANS.</span><div>Out of<br/>the house<span>.</span></div><p>Coffee. Courts. Cinema.<br/>Whatever you’re up for.</p></div><div className="auth-art-caption">More real life.<br/>Less scrolling.</div></div><div className="auth-art-top"><span>GOOD COMPANY IS CLOSE.</span><span>18+</span></div></aside>
  </main>;
}
export function EmailField(){return <label className="account-field">Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254}/></label>;}
export function PasswordField({newPassword=false,confirm=false}:{newPassword?:boolean;confirm?:boolean}){return <label className="account-field">{confirm?'Confirm password':'Password'}<input name={confirm?'confirm_password':'password'} type="password" autoComplete={newPassword?'new-password':'current-password'} placeholder={newPassword?'At least 10 characters':'Your password'} required minLength={newPassword?10:1} maxLength={72}/></label>;}
