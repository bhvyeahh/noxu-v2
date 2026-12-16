'use client';
import { useActionState, type ReactNode } from 'react';
import { INITIAL_STATE, type ActionState } from '@/lib/account';
export type FormAction = (state:ActionState, form:FormData)=>Promise<ActionState>;
export function ActionForm({action,children,label,pendingLabel='Please wait…',className='',secondary=false}:{action:FormAction;children?:ReactNode;label:string;pendingLabel?:string;className?:string;secondary?:boolean}){
  const [state,submit,pending]=useActionState(action,INITIAL_STATE);
  return <form className={`account-form ${className}`} action={submit}>
    {children}
    {state.error&&<p className="form-alert error" role="alert">{state.error}</p>}
    {state.success&&<p className="form-alert success" role="status">{state.success}</p>}
    <button className={secondary?'account-secondary':'account-primary'} disabled={pending} type="submit">{pending?pendingLabel:label}</button>
  </form>;
}
