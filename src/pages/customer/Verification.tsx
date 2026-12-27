import {useEffect, useState} from 'react';
import {ScanFace, ExternalLink, CircleCheck} from 'lucide-react';

const messages = {
  matched: 'The synthetic identity and face matched.',
  mismatch: 'The face did not match the selected record. Review the identity or retry.',
  expired: 'This session expired. Start a new check.',
  failed: 'The registry or face check failed. Try again later. For camera issues, check permissions and lighting.',
  not_found: 'No record found. Go back to review the selected identity.',
  error: 'BytID could not complete this check. Please try again later.',
  review: 'The result needs staff review. Your registration has not advanced.',
  pending: 'Waiting for BytID. Return here after finishing in the other tab.',
  busy: 'Checking your record with BytID…',
};
type Result = {status:keyof typeof messages; token?:string; url?:string};

async function check(path:string,body:object):Promise<Result>{
  try {
    const response=await fetch('/api/verification/'+path,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
      signal:AbortSignal.timeout(45000)
    });
    const result=await response.json();
    if (response.status===410) return {status:'expired'};
    if (!response.ok || !Object.prototype.hasOwnProperty.call(messages,result.status)) throw Error();
    return result;
  }catch{return {status:'error'}}
}

export default function Verification({method,done}:{method:string;done:()=>void}){
  const [scenario,setScenario]=useState('match');
  const [consent,setConsent]=useState(false);
  const [result,setResult]=useState<Result>();
  const hosted=scenario==='hosted';
  useEffect(()=>{
    if(result?.status!=='pending'||!result.token)return;
    let stopped=false;
    const timer=setTimeout(async()=>{
      const reply=await check('status',{token:result.token});
      if(!stopped)setResult(reply.status==='pending'?{...result}:reply);
    },5000);
    return ()=>{stopped=true;clearTimeout(timer)};
  },[result]);
  async function begin(){
    if(hosted&&!consent)return;
    setResult({status:'busy'});
    setResult(await check('start',{method:method.toLowerCase(),scenario,consent:true}));
  }
  return <section>
    <p>BytID sandbox · {method}</p>
    {!result ? <>
      <label>Verification path
        <select className="entryField w-full bg-transparent" value={scenario} onChange={e=>{setConsent(false);setScenario(e.target.value)}}>
          <option value="match">Simulated face match</option>
          <option value="hosted">BytID hosted camera</option>
          <option value="mismatch">Face mismatch</option>
          <option value="expired">Expired session</option>
          <option value="failed">Failed liveness</option>
          <option value="missing">Missing identity</option>
          <option value="outage">Registry unavailable</option>
        </select>
      </label>
      {hosted ? <>
        <p className="mt-4">Use a camera-enabled browser. Face the light, keep your face uncovered and follow the prompts. Return to this tab for the result.</p>
        <label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I understand that BytID may process my camera image for this sandbox liveness check.</label>
      </> : <p className="mt-4">Uses a synthetic record and no camera. No account will be opened.</p>}
      <button className="forward" disabled={hosted&&!consent} onClick={begin}><ScanFace/>{hosted?'Prepare camera check':'Run sandbox check'}</button>
    </> : <>
      <div role="status" className="rounded-2xl border p-4 my-4">
        {result.status==='matched' && <CircleCheck className="text-green-600 mb-2"/>}
        {messages[result.status]}
      </div>
      {result.status==='pending' && result.url &&
        <><a className="forward" href={result.url} target="_blank" rel="noopener noreferrer">Open BytID camera <ExternalLink size={16}/></a><p className="mt-4 text-sm">On a computer? Open the link in a new tab and use your browser’s QR sharing option to continue on your own phone. Keep the link private and leave this tab open.</p></>}
      {result.status==='matched' ? <button className="forward" onClick={done}>Continue</button> :
        result.status!=='busy' && <button className="alternate" onClick={()=>{setResult(undefined);setConsent(false)}}>{result.status==='pending'?'Stop waiting':'Review and retry'}</button>}
    </>}
  </section>;
}
