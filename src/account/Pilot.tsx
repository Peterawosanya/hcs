import Identity from './Identity';
import {useEffect,useState} from 'react';
import {Fingerprint,KeyRound,ShieldCheck} from 'lucide-react';
import {HeritageLogo} from '@/components/HeritageLogo';
import {api,passkey} from './api';

type Profile={identity:boolean;profile:string;authenticated:string};
export default function Pilot(){
  const [user,setUser]=useState<Profile>();
  const [busy,setBusy]=useState(true);
  const [note,setNote]=useState('');
  const [error,setError]=useState('');
  const supported=window.isSecureContext && !!window.PublicKeyCredential;
  useEffect(()=>{
    document.title='Heritage · Device sign-in';
    const load=()=>api<Profile>('account').then(setUser).catch(()=>setUser(undefined)).finally(()=>setBusy(false));
    load();
    const refresh=()=>{if(!document.hidden)load()};
    document.addEventListener('visibilitychange',refresh);
    return ()=>document.removeEventListener('visibilitychange',refresh);
  },[]);
  async function act(kind:'create'|'login'|'logout'|'remove'){
    if(busy)return;
    if(kind==='remove'&&!confirm('Delete this local profile and its session history? The passkey on your device must be removed separately.'))return;
    setBusy(true);setError('');setNote('');
    try{
      if(kind==='create'){
        await passkey('create');
        setNote('Passkey created. Sign in with it now to prove access.');
      }else if(kind==='login'){
        await passkey(false);
        setUser(await api<Profile>('account'));
      }else{
        await api(kind==='logout'?'auth/logout':'pilot/remove',{});
        setUser(undefined);
        setNote(kind==='logout'?'Signed out. You can sign in again.':'Profile deleted. Remove the Heritage Pilot passkey in your device settings.');
      }
    }catch(e){
      setError(e instanceof DOMException?'Device verification was cancelled or unavailable. Try again.':e instanceof Error?e.message:'Please try again.');
    }finally{setBusy(false)}
  }
  return <div className="entry auth">
    <div className="entryFrame">
      <header><HeritageLogo className="w-24"/><strong>Local pilot</strong></header>
      <aside aria-hidden="true"><svg viewBox="0 0 380 220">{Array.from({length:53},(_,i)=>
        <ellipse key={i} cx="253" cy="111" rx="183" ry="65" transform={'rotate('+i*3+' 253 111)'}/>)}</svg></aside>
      <main>
        <h1>{user?'Signed in':'Device sign-in'}<em>.</em></h1>
        {user?<div className="statusBox"><ShieldCheck/>Passkey verified
          <small>Heritage Pilot {user.profile} · {new Date(user.authenticated).toLocaleString('en-GB')}</small></div>:
          <p>Use your device’s screen lock, fingerprint or face unlock. Heritage receives a public key, not your biometric data.</p>}
        {note&&<div role="status" className="testNote">{note}</div>}
        {error&&<div role="alert" className="notice">{error}</div>}
        {!supported&&<p>Open this page in a passkey-enabled browser on localhost.</p>}
        {user?<button className="forward" disabled={busy} onClick={()=>act('logout')}>Sign out</button>:<>
          <button className="forward" disabled={busy||!supported} onClick={()=>act('create')}><KeyRound/>Create a local passkey</button>
          <button className="alternate" disabled={busy||!supported} onClick={()=>act('login')}><Fingerprint/>Sign in with passkey</button>
        </>}
        <section><h2>Verification status</h2>
          <div className="record">Device sign-in<strong>{user?'Verified':'Signed out'}</strong></div>
          <div className="record">Phone and email<span>Not verified</span></div>
          {!user?.identity&&<div className="record">BVN, NIN and face match<span>Not verified</span></div>}
          <p className="pt-3">No bank account is created. This pilot stores a random profile ID and passkey registration on this computer.</p>
        </section>
        {user?.identity&&<Identity key={user.profile}/>}
        {user&&<button className="alternate" disabled={busy} onClick={()=>act('remove')}>Delete local profile</button>}
      </main>
    </div>
  </div>;
}