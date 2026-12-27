import {useState} from 'react';
import {api} from './api';

export function EmailPilot({signedIn,refresh}:{signedIn?:boolean;refresh:()=>Promise<void>}){
  const [register,setRegister]=useState(false);
  const [sent,setSent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState('');
  async function submit(form:HTMLFormElement,resend=false){
    if(busy)return;
    const values=Object.fromEntries(new FormData(form));
    setBusy(true);setNote('');
    try{
      if(!signedIn){
        await api('pilot/password',{...values,register});
        if(register){
          setRegister(false);
          setNote('Profile created. Sign in with your password.');
        }else await refresh();
      }else if(!sent||resend){
        await api('pilot/send',{email:values.email});
        setSent(true);setNote('Code sent. It expires in five minutes.');
      }else{
        await api('pilot/confirm',{code:values.code});
        await refresh();
      }
    }catch(e){setNote(e instanceof Error?e.message:'Try again.')}
    finally{setBusy(false)}
  }
  return <form className="my-4 space-y-3" onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
    <label className="block">Email address<input name="email" type="email" autoComplete="username" required readOnly={sent}/></label>
    {!signedIn&&<label className="block">Password · 15 characters minimum<input name="password" type="password" minLength={15} maxLength={256} required autoComplete={register?'new-password':'current-password'}/></label>}
    {sent&&<label className="block">Six-digit email code<input name="code" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" required/></label>}
    {note&&<p className="notice" role="status">{note}</p>}
    <button className="forward" disabled={busy}>{signedIn?(sent?'Verify email':'Send verification code'):(register?'Create local profile':'Sign in with password')}</button>
    {!signedIn&&<button type="button" className="alternate" disabled={busy} onClick={()=>{setRegister(!register);setNote('')}}>{register?'Already registered? Sign in':'Create an email profile'}</button>}
    {sent&&<button type="button" disabled={busy} className="alternate" onClick={e=>void submit(e.currentTarget.form!,true)}>Resend code</button>}
  </form>;
}