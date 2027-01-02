import {useEffect,useState,type ReactNode} from 'react';
import {House,ShieldCheck,Sun,Moon,UserRound,Users,LogOut,RefreshCw} from 'lucide-react';
import {QRCodeSVG} from 'qrcode.react';
import {HeritageLogo} from '@/components/HeritageLogo';
import {api,type Account} from './api';
import '../layouts/customer.css';
import './platform.css';

type Profile={state:string;name:string;reason?:string;synthetic:boolean;available:boolean;
  checks:{method:string;state:string;url?:string}[]};
type Customer={owner:string;name:string;state:string;updated:string;credit:boolean;bvn?:string;nin?:string;reason?:string};
type Summary={source:string;accounts:{lender:string;status:string;performance:string}[]};
type Props={onboarding:boolean;account:Account;security:ReactNode;dark:boolean;toggle:()=>void};
const status:Record<string,string>={draft:'Complete your profile',submitted:'Awaiting staff review',approved:'Profile approved',declined:'Review required'};
const message=(e:unknown)=>e instanceof Error?e.message:'Please try again.';

export default function Platform({onboarding,account,security,dark,toggle}:Props){
  const sandbox=!!account.fixture&&account.sandbox;
  const staff=account.role==='reviewer';
  const [tab,setTab]=useState(staff?'Customers':onboarding?'Verification':'Home');
  const [profile,setProfile]=useState<Profile>();
  const [list,setList]=useState<Customer[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [credit,setCredit]=useState<{owner:string;data:Summary}>();
  const load=()=>staff?api<Customer[]>('staff/customers').then(setList):api<Profile>('profile').then(setProfile);
  useEffect(()=>{
    let active=true;
    (staff?api<Customer[]>('staff/customers').then(v=>{if(active)setList(v)}):
      api<Profile>('profile').then(v=>{if(active)setProfile(v)})).catch(e=>{if(active)setError(message(e))});
    const hide=()=>{if(document.hidden)setCredit(undefined)};
    document.addEventListener('visibilitychange',hide);
    return ()=>{active=false;document.removeEventListener('visibilitychange',hide)};
  },[staff]);
  useEffect(()=>{
    if(!credit)return;
    const timeout=setTimeout(()=>setCredit(undefined),120000);
    return ()=>clearTimeout(timeout);
  },[credit]);
  async function run(action:()=>Promise<unknown>){
    if(busy)return;
    setBusy(true);setError('');setNotice('');setCredit(undefined);
    try{await action()}catch(e){setError(message(e))}finally{setBusy(false)}
  }
  function update(route:string,body:object){
    void run(async()=>{
      const next=await api<Profile>('profile'+route,body);
      setProfile(next);
      if(route==='/submit'&&onboarding)location.replace('/app');
    });
  }
  const go=(name:string)=>{setTab(name);setError('');setNotice('');setCredit(undefined);window.scrollTo(0,0)};
  const tabs=staff?['Customers','Security']:onboarding?['Verification','Security']:['Home','Verification','Security'];
  const count=profile?.checks.filter(c=>c.state==='verified').length??0;
  const shown=list.filter(c=>(c.name+' '+c.state+' '+c.owner).toLowerCase().includes(search.toLowerCase()));
  return <div className={'bank platform'+(dark?' night':'')}>
    <header><HeritageLogo className="w-20"/><small>{sandbox?'BytID sandbox':account.board?'Synthetic test':staff?'Staff':'Personal'}</small>
      <nav>{tabs.map(name=><a href={'#'+name} key={name} className={tab===name?'active':''} onClick={e=>{e.preventDefault();go(name)}}>
        {name==='Home'?<House/>:name==='Verification'?<ShieldCheck/>:name==='Customers'?<Users/>:<UserRound/>}{name}</a>)}</nav>
      <button aria-label="Toggle theme" onClick={toggle}>{dark?<Sun/>:<Moon/>}</button>
      <button aria-label="Sign out" disabled={busy} onClick={()=>run(async()=>{await api('auth/logout',{});location.replace('/login')})}><LogOut/></button>
    </header>
    <main>
      {account.board&&<p className="flag">{sandbox?'BytID sandbox · Test identities only · No live banking or messages':'Test environment · No live checks, messages or banking'}</p>}
      {error&&<p role="alert" className="flag">{error}</p>}
      {notice&&<p role="status" className="flag">{notice}</p>}
      {tab==='Security'?<div className="panel auth">{security}</div>:<>
        <div className="heading"><h1>{staff?'Customer review':tab==='Home'?profile?.name?'Hello, '+profile.name.split(' ')[0]:'Welcome':'Verification'}<em>.</em></h1>
          <button disabled={busy} aria-label="Refresh" onClick={()=>run(load)}><RefreshCw size={19}/></button></div>
        {staff?<div className="stack">
          <label>Search recent profiles<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setCredit(undefined)}} placeholder="Name, profile ID or status"/></label>
          <p>{shown.length} {shown.length===1?'profile':'profiles'} · {list.filter(v=>v.state==='submitted').length} awaiting review · Latest 200</p>
          {shown.map(c=><article key={c.owner} className="panel stack">
            <h2>{c.name}<small>{c.state}</small></h2>
            <p>{c.owner.slice(0,8)} · Updated {new Date(c.updated).toLocaleString('en-GB')}</p>
            <div className="pair"><span>BVN · {c.bvn||'Not started'}</span><span>NIN · {c.nin||'Not started'}</span></div>
            {c.reason&&<p>{c.reason}</p>}
            {c.credit&&<button className="subtle" disabled={busy} onClick={()=>run(async()=>{
              const data=await api<Summary>('staff/credit',{owner:c.owner});
              if(!document.hidden)setCredit({owner:c.owner,data});
            })}>Review authorized credit summary</button>}
            {credit?.owner===c.owner&&<div className="flag"><strong>{credit.data.source}</strong>
              {credit.data.accounts.map((a,i)=><p key={i}>{a.lender} · {a.status} · {a.performance}</p>)}
              <button onClick={()=>setCredit(undefined)}>Close summary</button></div>}
            {c.state==='submitted'&&<form className="stack" onSubmit={e=>{
              e.preventDefault();
              const reason=String(new FormData(e.currentTarget).get('decision'));
              const state=reason==='approve'?'approved':'declined';
              if(!confirm('Mark this onboarding profile as '+state+'?'))return;
              void run(async()=>{await api('staff/decision',{owner:c.owner,state,reason});await load()});
            }}>
              <p>Verify the supporting evidence separately. This decision covers onboarding only. It cannot authorize credit or open a bank account.</p>
              <select name="decision" required defaultValue=""><option value="" disabled>Choose decision</option><option value="approve">Approve profile</option>
                {['Details differ','Identity review required','Incomplete information'].map(r=><option key={r} value={r}>Decline · {r}</option>)}</select>
              <button disabled={busy} className="cta">Record decision</button>
            </form>}
          </article>)}
        </div>:profile&&tab==='Home'?<div className="overview">
          <section className="panel balance"><svg aria-hidden="true" viewBox="0 0 400 320">{Array.from({length:58},(_,i)=>
            <ellipse key={i} cx="245" cy="157" rx="186" ry="82" transform={'rotate('+i*2.6+' 245 157)'}/>)}</svg>
            <span>Available balance</span><strong>—</strong><span>Awaiting our banking partner</span>
            <div className="mt-auto">Transfers and deposits are unavailable.</div></section>
          <section className="panel credit"><h2>Credit</h2><p>Loan information is unavailable. No borrowing limit has been assigned.</p>
            {!account.fixture&&profile.synthetic&&profile.state==='approved'&&<button className="subtle mt-4" disabled={busy} onClick={()=>run(async()=>{
              await api('services/credit/share-test',{consent:true});
              setNotice('Sample credit summary shared for 24 hours.');
            })}>Share test credit summary for review</button>}
          </section>
          <button className="investBanner" onClick={()=>go('Verification')}><span>{status[profile.state]}<small>Identity checks · {count} of 2 complete</small></span><span>View →</span></button>
          <section className="panel activity"><h2>Recent activity</h2><p>Banking activity will appear here once connected.</p></section>
          <section className="panel"><h2>Investments</h2><p>Currently unavailable.</p></section>
        </div>:profile&&<div className="stack">
          {onboarding&&<div className="flag">Step 3 of 3 · Identity and face verification · {count} of 2 complete
            {profile.state!=='draft'&&<a href="/app"> · Return to dashboard</a>}</div>}
          <section className="panel stack"><h2>{status[profile.state]}</h2><p>{account.email} · Phone ending {account.phone}</p>
            {profile.reason&&<p>{profile.reason} · Contact Heritage for review.</p>}
            {profile.state==='draft'&&!profile.checks.length?<form className="stack" onSubmit={e=>{
              e.preventDefault();update('',{name:new FormData(e.currentTarget).get('name')});
            }}><label>{account.fixture?'Assigned test name':'Full legal name'}<input name="name" required minLength={2} maxLength={100} readOnly={!!account.fixture} defaultValue={account.fixture?.name??profile.name} placeholder={profile.synthetic?'Use a sample name':'As shown on your ID'}/></label>
              <button disabled={busy} className="cta">Save profile</button></form>:<strong>{profile.name}</strong>}
          </section>
          {profile.name&&['bvn','nin'].map(method=>{
            const check=profile.checks.find(c=>c.method===method);
            return <section className="panel stack" key={method}><h2>{method.toUpperCase()} <small>{check?.state.replace(/_/g,' ')||'Not started'}</small></h2>
              {!check&&profile.available&&<form className="stack" onSubmit={e=>{e.preventDefault();update('/check',{method,action:'start',consent:true})}}>
                <label><input type="checkbox" required/> {sandbox?'I agree to send the assigned test identity to the BytID sandbox and open its hosted liveness check. Do not use real identity details.':profile.synthetic?'Run a simulated ID, liveness and face check.':'I consent to BytID checking my '+method.toUpperCase()+' and face for onboarding, including liveness. Heritage keeps consent, request identifiers and the outcome. Provider charges may apply.'}</label>
                <button disabled={busy} className="cta">Start {method.toUpperCase()} check</button></form>}
              {!profile.available&&<p>Identity service unavailable.</p>}
              {check?.url&&<><p>{sandbox?'Use the sandbox link privately. Return here to refresh the result.':'Scan privately. Do not share this link.'}</p><QRCodeSVG marginSize={4} size={180} value={check.url}/><a href={check.url} target="_blank" rel="noreferrer">Open BytID on this device ↗</a></>}
              {check?.state==='pending'&&<button disabled={busy} className="subtle" onClick={()=>update('/check',{method,action:'refresh'})}>{profile.synthetic?'Complete simulation':'Refresh verification'}</button>}
              {check&&!['verified','pending','starting'].includes(check.state)&&<p>Contact Heritage for manual review before trying again.</p>}
            </section>;
          })}
          {profile.state==='draft'&&profile.name&&<button className="cta" disabled={busy||count!==2} onClick={()=>update('/submit',{})}>Submit profile for review</button>}

        </div>}
      </>}
    </main>
  </div>;
}
