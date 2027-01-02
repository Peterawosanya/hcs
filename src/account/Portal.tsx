import {useEffect,useState,type FormEvent} from 'react';
import {ArrowRight,Fingerprint,LockKeyhole,Moon,Sun,ShieldCheck,Smartphone} from 'lucide-react';
import {HeritageLogo} from '@/components/HeritageLogo';
import {AccountError,api,passkey,type Account,type Challenge,type Health} from './api';
import '../index.css';
import '../pages/customer/access.css';
import './style.css';

import Platform from './Platform';
const integrated=import.meta.env.MODE==='platform'||import.meta.env.HCS_PLATFORM===true;
const onboarding=integrated&&location.pathname==='/signup'&&new URLSearchParams(location.search).get('step')==='identity';
const path=integrated&&(location.pathname==='/admin'||onboarding)?'/app':location.pathname;
const kind=path==='/signup'?'signup':path==='/recover'?'recover':'login';
const title={signup:'Create your account',login:'Welcome back',recover:'Recover access'};
const time=(date:string)=>new Date(date).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'});

export default function Portal(){
  const home=integrated&&path==='/';
  const [closed,setClosed]=useState(false);
  const [health,setHealth]=useState<Health>();
  const [account,setAccount]=useState<Account>();
  const [dark,toggle]=useState(()=>localStorage.getItem('heritage-theme')==='dark');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [challenge,setChallenge]=useState<Challenge>();
  const [method,choose]=useState('bvn');
  const [consent,setConsent]=useState(false);
  const [audit,setAudit]=useState<{account:string;event:string;created:string;subject?:string}[]>([]);
  const reload=async()=>setAccount(await api<Account>('account'));
  useEffect(()=>{
    document.title=(home?'Welcome':path==='/app'?'Your account':title[kind])+' · Heritage';
    api<Health>('health').then(async data=>{
      if(home){
        try{
          await api<Account>('account');
          location.replace('/app');
          return;
        }catch(e){if(!(e instanceof AccountError&&e.status===401))throw e}
      }
      setHealth(data);
      if(path==='/app')await reload();
    }).catch(e=>{
      if(e instanceof AccountError&&e.code==='PLATFORM_CLOSED')setClosed(true);
      else setError('Account service unavailable. Please try again later.');
    });
    const check=()=>{if(path==='/app' && document.visibilityState==='visible')reload().catch(()=>setAccount(undefined))};
    const restore=(event:PageTransitionEvent)=>{if(event.persisted)location.reload()};
    document.addEventListener('visibilitychange',check);
    window.addEventListener('pageshow',restore);
    return ()=>{document.removeEventListener('visibilitychange',check);window.removeEventListener('pageshow',restore)};
  },[home]);
  async function run(fn:()=>Promise<unknown>){
    if(busy)return;
    setError('');setBusy(true);
    try{await fn()}catch(e){
      setError(e instanceof DOMException?'Device verification was cancelled or unavailable.':e instanceof Error?e.message:'Try again.');
    }finally{setBusy(false)}
  }
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    run(async()=>{
      if(!challenge){
        setChallenge(await api<Challenge>('auth/start',{kind,...fields}));
        window.scrollTo(0,0);
      }else{
        if(fields.pin!==fields.confirm)throw Error('The entries do not match.');
        const result=await api<{reset?:boolean}>('auth/finish',{token:challenge.token,sms:fields.sms,mail:fields.mail,pin:fields.pin});
        location.replace(result.reset?'/login?reset=1':integrated&&kind==='signup'?'/signup?step=identity':'/app');
      }
    });
  }
  async function revoke(kind:string,id:string){
    await api('account/revoke',{kind,id});await reload();
  }
  const alert=error&&<p role="alert" className="notice">{error}</p>;
  const welcome=<section className="intro">
    <small>Personal accounts</small>
    <h1>Welcome to Heritage<em>.</em></h1>
    {closed?<><p role="status">Registration and sign-in are currently closed. Please check back later.</p>
      <button className="alternate" onClick={()=>location.reload()}>Check availability</button></>:
      <><p>Create your profile, verify your identity and follow your application through review.</p>
      <a className="forward" href="/signup">Create a profile <ArrowRight size={18}/></a>
      <a className="alternate" href="/login">Sign in</a></>}
    <div className="introNote"><ShieldCheck size={20}/><p>Signing up won’t trigger a credit check. Transfers and deposits are unavailable.</p></div>
  </section>;
  const form=<form key={challenge?'confirm':'start'} onSubmit={submit}>
    {integrated&&kind==='signup'&&<small>Step {challenge?2:1} of 3 · {challenge?'Confirm contacts':'Contact details'}</small>}
    <h1>{challenge?'Confirm your details':title[kind]}<em>.</em></h1>
    {location.search==='?reset=1'&&<p>Sign in with your new credentials.</p>}
    {challenge?<p>Codes expire in five minutes. {kind==='login'?'Confirm your phone number.':'Confirm your phone number and email.'}</p>:
      <p>{kind==='login'?(integrated?'Use your email and password, then confirm the SMS code.':'Use your mobile number and six-digit PIN.'):kind==='signup'?(integrated?'Confirm your phone and email, then complete BVN, NIN and face verification. Signing up does not check your credit.':'Verify your phone and email to create a Heritage profile.'):'Confirm both contacts to reset access and revoke existing sessions and passkeys.'}</p>}
    {health?.board&&<div className="testNote">{challenge?'Test codes · No messages sent':'Use test credentials only. Never enter personal details or reuse a password.'}
      {challenge?.test&&<strong>SMS {challenge.test.sms} {challenge.test.mail&&' · Email '+challenge.test.mail}</strong>}</div>}
    <fieldset disabled={busy||!health}>
      {!challenge?<>{(!integrated||kind!=='login')&&<label>Mobile number<input type="tel" name="phone" placeholder="08000000123" required autoComplete="tel"
        readOnly={!!health?.fixture} defaultValue={health?.fixture?.phone??(health?.board?'08000000123':'')}/></label>}
        {(integrated||kind!=='login')&&<label>Email address<input name="email" type="email" required autoComplete="email" readOnly={!!health?.fixture} defaultValue={health?.fixture?.email??(health?.board?'board@example.test':'')}/></label>}
      </>:<>
        <label>SMS code<input name="sms" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required/></label>
        {kind!=='login'&&<label>Email code<input name="mail" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete="off"/></label>}
      </>}
      {((kind==='login')!==!!challenge)&&<>
        {integrated?<label>{challenge?'New password':'Password'}<input name="pin" type="password" minLength={15} maxLength={256} placeholder="15 characters minimum" required autoComplete={challenge?'new-password':'current-password'}/></label>:<label>{challenge?'New PIN':'Login PIN'}<input name="pin" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete={challenge?'new-password':'current-password'} placeholder="6 digits"/></label>}
        {challenge&&integrated&&<label>Confirm password<input name="confirm" type="password" minLength={15} maxLength={256} required autoComplete="new-password"/></label>}
        {challenge&&!integrated&&<label>Confirm PIN<input name="confirm" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required autoComplete="new-password"/></label>}
      </>}
      {alert}
      {!challenge&&kind==='login'&&<a className="forgot" href="/recover">Recover access</a>}
      <button className="forward">{busy?'Please wait…':challenge?kind==='recover'?'Reset access':kind==='signup'?'Create profile':'Sign in':'Request verification code'} <ArrowRight size={18}/></button>
      {challenge?<button type="button" className="alternate" onClick={()=>{setChallenge(undefined);setError('')}}>Change details or request new codes</button>:
        !health?.fixture&&kind==='login'&&<button type="button" className="alternate" onClick={()=>run(async()=>{await passkey(false);location.replace('/app')})}><Fingerprint/>Sign in with a passkey</button>}
    </fieldset>
    <div className="swap">{kind==='login'?<>New to Heritage? <a href="/signup">Create account</a></>:<a href="/login">Back to sign in</a>}</div>
  </form>;
  const profile=account&&<>
    <div className="flex items-center justify-between"><h1>Your account<em>.</em></h1>
      <button onClick={()=>run(async()=>{await api('auth/logout',{});location.replace('/login')})}>Sign out</button></div>
    <p>+234 ••• ••• {account.phone} · {account.email}</p>
    <div className="statusBox"><ShieldCheck/>Phone and email confirmed<small>Profile only · Banking services are unavailable.</small></div>
    {account.sandbox&&!account.fixture&&<section>
      <h2>BytID verification</h2><p>Sandbox only. Run a synthetic lookup and simulated face match.</p>
      <div className="grid grid-cols-2 gap-3">{['bvn','nin'].map(m=><button className="alternate" key={m} aria-pressed={method===m} onClick={()=>{choose(m);setConsent(false)}}>{m.toUpperCase()}</button>)}</div>
      <label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>Use a synthetic {method.toUpperCase()} and a simulated face. No camera or real ID.</label>
      <button className="forward" disabled={!consent||busy} onClick={()=>run(async()=>{await api('account/sandbox',{method,consent});setConsent(false);await reload()})}>{busy?'Checking…':'Check with BytID'}</button>
      <div role="status">{account.checks.map(c=><div className="record" key={c.created}>{c.method.toUpperCase()} · {time(c.created)}<strong>{c.status}</strong></div>)}</div>
    </section>}
    {alert}
    {!account.fixture&&<section><h2>Passkeys</h2><p>Use your device’s fingerprint, face recognition or screen lock.</p>
      {account.keys.map(k=><div className="record" key={k.credential}>{time(k.created)}<button onClick={()=>run(()=>revoke('passkey',k.credential))}>Remove</button></div>)}
      <button disabled={busy} className="alternate" onClick={()=>run(async()=>{await passkey(true);await reload()})}><Fingerprint/>Add passkey</button>
    </section>}
    <section><h2>Signed-in devices</h2>{account.sessions.map(s=><div className="record" key={s.id}><Smartphone size={16}/>{s.device} · {time(s.seen)}{s.id===account.sid?<b>This device</b>:<button onClick={()=>run(()=>revoke('session',s.id))}>Revoke</button>}</div>)}</section>
    {account.role==='reviewer'&&<section><button className="alternate" onClick={()=>run(async()=>setAudit(await api('staff/audit')))}>View access log</button>
      {audit.map((a,i)=><div className="record" key={i}>{time(a.created)} · {a.account} · {a.event} {a.subject&&'· '+a.subject}</div>)}</section>}
  </>;
  if(integrated&&account?.operations)return <Platform onboarding={onboarding} key={account.sid} account={account} security={profile} dark={dark} toggle={()=>{localStorage.setItem('heritage-theme',dark?'light':'dark');toggle(!dark)}}/>;
  return <div className="entry auth" data-dark={dark}>
    <div className="entryFrame">
      <header><HeritageLogo className="w-24"/>{health?.board&&<strong>{health.sandbox&&health.fixture?'BytID sandbox':integrated?'Synthetic test':'Board test'}</strong>}<button aria-label="Toggle theme" onClick={()=>{localStorage.setItem('heritage-theme',dark?'light':'dark');toggle(!dark)}}>{dark?<Sun/>:<Moon/>}</button></header>
      <aside aria-hidden="true"><svg viewBox="0 0 380 220">{Array.from({length:53},(_,i)=>
        <ellipse key={i} cx="253" cy="111" rx="183" ry="65" transform={'rotate('+i*3+' 253 111)'}/>)}</svg></aside>
      <main>{closed?welcome:!health?(error?<section><h1>Unable to connect<em>.</em></h1>{alert}<button className="alternate" onClick={()=>location.reload()}>Try again</button></section>:<p role="status">Connecting…</p>):home?welcome:path==='/app'?profile||alert||<p>Checking session…</p>:form}
        <footer><LockKeyhole/>{health?.fixture&&health.sandbox?'Private sandbox · Test contacts only':health?.board?'Synthetic test environment · No live banking':'Heritage Credit Solutions'}</footer>
      </main>
    </div>
  </div>;
}
