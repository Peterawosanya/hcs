import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Fingerprint, Landmark, IdCard, LockKeyhole, Moon, ScanFace, Sun } from 'lucide-react';
import { HeritageLogo } from '@/components/HeritageLogo';
import Verification from './Verification';
import './access.css';

const sandbox = import.meta.env.MODE==='onboarding' && !__BOARD_DEMO__;
const preview = (import.meta.env.DEV || __BOARD_DEMO__ || sandbox);
const labels = {
  login: 'Welcome back', signup: 'Create your account', recover: 'Recover access',
  code: 'Check your phone', identity: 'Verify your identity', face: 'Face check',
  pin: 'Create a login PIN', passkey: 'Use a passkey', mismatch: 'Face match failed',
  expired: 'Session expired', pending: 'Checking your identity', complete: 'Preview complete',
};
type Step = keyof typeof labels;

export default function Access() {
  const {pathname} = useLocation();
  const [params] = useSearchParams();
  const flow = params.get('flow') || params.get('step');
  const first = pathname==='/signup' || flow==='register' ? 'signup'
    : pathname==='/recover' || flow==='recovery' ? 'recover'
    : pathname==='/verify' || ['identity','verify','face'].includes(flow || '') ? 'identity'
    : flow==='passkey' ? 'passkey' : 'login';
  return <Journey key={first} first={first}/>;
}

function Journey({first}:{first:Step}) {
  const [history,setHistory] = useState<Step[]>([first]);
  const step=history[history.length-1];
  const [method,setMethod]=useState<'BVN'|'NIN'>('BVN');
  const [consent,agree]=useState(false);
  const [code,setCode]=useState('');
  const [demoPin,setDemoPin]=useState('');
  const [demoError,setDemoError]=useState(false);
  const navigate=useNavigate();
  // Temporary management preview only; this is not authentication.
  function demoLogin(){
    if(preview && demoPin==='1') navigate('/app');
    else setDemoError(true);
  }
  const [dark,setDark]=useState(()=>localStorage.getItem('heritage-theme')==='dark');
  const title=useRef<HTMLHeadingElement>(null);
  const recovering=first==='recover';
  const phone=step==='login'||step==='signup'||step==='recover';
  const progress=['signup','code','identity','face','pin'].indexOf(step);
  const heading=step==='pin' && recovering?'Reset your login PIN':labels[step];
  useEffect(()=>{
    document.title=heading+' · Heritage';
    title.current?.focus();
    window.scrollTo(0,0);
  },[heading]);
  function go(next:Step){
    if(preview) setHistory(h=>[...h,next]);
  }
  function action(text:string,next:Step,blocked=false){
    return <button className="forward" disabled={!preview || blocked} onClick={()=>go(next)}>{text}<ArrowRight size={18}/></button>;
  }
  return <div className="entry" data-dark={dark}>
    <div className="entryFrame">
      <header>
        <Link to="/login" aria-label="Heritage sign in"><HeritageLogo className="w-24" /></Link>
        <button aria-label="Dark mode" aria-pressed={dark} onClick={()=>{
          localStorage.setItem('heritage-theme',dark?'light':'dark');setDark(!dark);
        }}>{dark?<Sun/>:<Moon/>}</button>
      </header>
      <aside aria-hidden="true">
        <svg viewBox="0 0 380 220">{Array.from({length:53},(_,i)=>
          <ellipse key={i} cx="253" cy="111" rx="183" ry="65" transform={'rotate('+i*3+' 253 111)'}/>)}</svg>
      </aside>
      <main>
        {step!=='login' && (history.length>1 ?
          <button className="back" onClick={()=>{agree(false);setCode('');setHistory(h=>sandbox && h[h.length-2]==='face'?h.slice(0,-2):h.slice(0,-1))}}><ArrowLeft/>Back</button>
          : <Link className="back" to="/login"><ArrowLeft/>Sign in</Link>)}
        {first==='signup' && progress>=0 && <div className="stage">Step {progress+1} of 5<progress max={5} value={progress+1}/></div>}
        <h1 ref={title} tabIndex={-1}>{heading}<em>.</em></h1>
        {phone && <>
          <p>{!preview?'Account access is not connected yet.':step==='login'?'Board demo: use the test number and PIN 1. Do not enter real credentials.':step==='signup'?'Continue with the sample mobile number.':'Recover the sample account.'}</p>
          <label>Phone number<span className="entryField"><b>+234</b><input type="tel" readOnly disabled={!preview && step!=='login'} value={preview || step==='login'?'000 000 0123':''} placeholder="Phone number"/></span></label>
          {step==='login' && <>
            <label>Login PIN<span className="entryField"><LockKeyhole/><input disabled={!preview} maxLength={1} type="text" inputMode="numeric" autoComplete="off" value={demoPin} onChange={e=>{setDemoPin(e.target.value);setDemoError(false)}} onKeyDown={e=>{if(e.key==='Enter') demoLogin()}} placeholder="Enter demo PIN" aria-invalid={demoError}/></span></label>
            <Link className="forgot" to="/recover">Forgot PIN?</Link>
          </>}
          {step==='login' && demoError && <p role="alert">Incorrect demo PIN. Use 1.</p>}
          {step==='login' ? <button type="button" className="forward" disabled={!preview} onClick={demoLogin}>Demo sign in <ArrowRight/></button>
            : action('Continue','code')}
          {step==='login' && <button className="alternate" disabled={!preview} onClick={()=>go('passkey')}><Fingerprint/>Sign in with a passkey</button>}
          {step!=='recover' && <div className="swap">{step==='login'?'New to Heritage?':'Already registered?'} <Link to={step==='login'?'/signup':'/login'}>{step==='login'?'Create account':'Sign in'}</Link></div>}
        </>}
        {step==='code' && <>
          <p>Test number +234 000 000 0123. No SMS was sent.</p>
          <div className="digits">{Array.from({length:6},(_,i)=><b key={i}>{code[i]||'–'}</b>)}</div>
          {code!=='123456' && <button className="alternate" onClick={()=>setCode('123456')}>Fill test code</button>}
          {action('Confirm code',recovering?'pin':'identity',code!=='123456')}
        </>}
        {step==='identity' && <>
          <p>Choose a record to compare with your face.</p>
          {(['BVN','NIN'] as const).map(m=><button key={m} className="choice" aria-pressed={method===m} onClick={()=>{setMethod(m);agree(false)}}>
            {m==='BVN'?<Landmark/>:<IdCard/>}<span>{m}<small>{m==='BVN'?'Bank Verification Number':'National Identification Number'}</small></span>{m===method&&<Check/>}
          </button>)}
          <label>{method}<span className="entryField"><input readOnly disabled={!preview} placeholder="11 digits" value={sandbox?'Synthetic record only':preview?'•••••••0123':''}/></span></label>
          <label className="consent"><input type="checkbox" checked={consent} disabled={!preview} onChange={e=>agree(e.target.checked)}/>{sandbox?'I agree to send a synthetic '+method+' to BytID for sandbox verification.':'Simulate consent for a BytID '+method+' and face check. Nothing will be shared.'}</label>
          {action('Continue to face check','face',!consent)}
        </>}
        {step==='face' && sandbox && consent && <Verification method={method} done={()=>go(first==='signup'?'pin':'complete')}/>}
        {step==='face' && !sandbox && <>
          <div className="faceGuide"><ScanFace size={98}/></div>
          <p>Simulate a face check with the sample identity.</p>
          <p>Bytid would check that you’re present and compare your face with your {method} record. The camera stays off here.</p>
          {action('Preview face check','pending')}
        </>}
        {step==='pending' && <>
          <p>Choose a test outcome for the {method} check.</p>
          {action('Matching face',first==='signup'?'pin':'complete')}
          <button className="alternate" onClick={()=>go('mismatch')}>Face mismatch</button>
          <button className="alternate" onClick={()=>go('expired')}>Expired session</button>
        </>}
        {(step==='expired'||step==='mismatch') && <>
          <p>Check your selected identity record and try again in good lighting.</p>
          <button className="forward" onClick={()=>{agree(false);setHistory(h=>h.slice(0,h.indexOf('identity')+1))}}>Review identity</button>
        </>}
        {step==='pin' && <>
          <p>Use a separate PIN for Heritage. This preview uses a fixed example.</p>
          {['New login PIN','Confirm PIN'].map(text=><label key={text}>{text}<span className="entryField"><LockKeyhole/><input type="password" readOnly value="••••••"/></span></label>)}
          {action('Finish preview','complete')}
        </>}
        {step==='passkey' && <>
          <Fingerprint size={70}/><p>Your device would request a fingerprint, face scan or device PIN. This preview won’t open a system prompt.</p>
          {action('Preview passkey','complete')}
        </>}
        {step==='complete' && <><p>No account, credentials or identity status have changed.</p>{preview && <Link className="forward" to="/app">Open demo account</Link>}<Link className="alternate" to="/login">Return to sign in</Link></>}
        <footer><LockKeyhole size={15}/>{sandbox?'BytID sandbox · No real accounts or banking transactions.':preview && step==='login'?'Board demo only. No real authentication or banking transactions.':preview?'Test data only. No personal information is sent.':'Account access is not connected yet. Inputs are disabled.'}</footer>
      </main>
    </div>
  </div>;
}
