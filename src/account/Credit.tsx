import {useEffect,useState} from 'react';
import {api} from './api';

type Report={state:string;accounts?:{lender:string;status:string;performance:string;opened:string;currency:string;opening:number|null}[]};
export default function Credit(){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [report,setReport]=useState<Report>();
  const [done,setDone]=useState(false);
  useEffect(()=>{
    if(!report)return;
    const hide=()=>setReport(undefined);
    const timer=setTimeout(hide,180000);
    document.addEventListener('visibilitychange',hide);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',hide)};
  },[report]);
  return <section>
    <h2>Review my credit history</h2>
    <p>Private self-review only. Requires verified email, BVN and NIN. Sign in within five minutes of submitting.</p>
    <p>Heritage compares the visible digits of your masked BVN and sends your full BVN to BytID for a bureau report. Only consent time, purpose, request reference and status are kept locally for your profile.</p>
    <p>The summary disappears after three minutes or when you switch tabs. No loan application is created.</p>
    {error&&<p role="alert" className="notice">{error}</p>}
    {!done&&<form autoComplete="off" onSubmit={async e=>{
      e.preventDefault();
      if(busy)return;
      const form=e.currentTarget;
      const bvn=String(new FormData(form).get('bvn'));
      form.reset();setBusy(true);setError('');
      try{
        const result=await api<Report>('credit/self',{bvn,consent:true,purpose:'self-accuracy-v1',fee:750});
        setDone(true);
        if(!document.hidden)setReport(result);
      }catch(err){setError(err instanceof Error?err.message:'Check BytID before retrying.')}
      finally{setBusy(false)}
    }}>
      <label className="block my-3">My BVN<input type="password" autoComplete="off" name="bvn" required inputMode="numeric" pattern="[0-9]{11}" maxLength={11}/></label>
      <label className="block text-sm"><input type="checkbox" required/> I request my own report to check its accuracy. I consent to Heritage obtaining it through BytID and authorize the ₦750 report fee.</label>
      <button className="forward" disabled={busy}>{busy?'Requesting…':'Request my report · ₦750'}</button>
    </form>}
    {done&&!report&&<p>Private summary closed.</p>}
    {report&&<>
      <p role="status">{report.state==='not_found'?'No credit history was returned.':(report.accounts?.length??0)+' accounts reported'}</p>
      {report.accounts?.map((a,i)=><article key={i} className="notice">
        <strong>{a.lender}</strong><p>{a.status} · {a.performance}</p><p>Opened {a.opened}</p>
        {a.opening!==null&&<p>Opening balance {a.currency} {a.opening.toLocaleString('en-NG')}</p>}
      </article>)}
      <button className="alternate" onClick={()=>setReport(undefined)}>Close summary</button>
    </>}
  </section>;
}