import {useEffect,useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {api} from './api';

type Check={state:string;first?:string;previous?:string;reference?:string;retry?:boolean;method?:string;url?:string};
const messages:Record<string,string>={
  starting:'Creating your link…', pending:'Awaiting completion on BytID',
  verified:'ID, liveness and face match verified', expired:'Link expired',
  face_mismatch:'Face did not match', face_unavailable:'No usable registry photo',
  not_found:'ID not found', liveness_failed:'Liveness failed', error:'Provider error',
  rejected:'Request rejected. Resolve the issue before retrying.',
  review:'Unconfirmed. Check the BytID dashboard.'
};
export default function Identity(){
  const [check,setCheck]=useState<Check>();
  const [method,setMethod]=useState('bvn');
  const [consent,setConsent]=useState(false);
  const [replace,setReplace]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    api<Check>('identity/status',{}).then(c=>{if(active)setCheck(c)})
      .catch(()=>{if(active)setError('Refresh to load your status.')});
    return ()=>{active=false};
  },[]);
  async function submit(start:boolean){
    setBusy(true);setError('');
    try{
      setCheck(await api<Check>(start?'identity/start':'identity/status',start?{method:check?.method??method,consent:check?.reference?replace:consent,retry:!!check?.retry,replace:check?.reference,acceptNewCharges:replace}:{refresh:true}));
    }catch(e){
      setError(e instanceof Error?e.message:'Try again.');
      setConsent(false);
      if(start)setCheck(await api<Check>('identity/status',{}).catch(()=>undefined));
    }
    finally{setReplace(false);setBusy(false)}
  }
  return <section>
    <h2>Live identity check · BytID</h2>
    <p>Heritage saves consent time, ID type, request identifiers and result locally. BytID handles your ID and face data. Deleting this profile does not erase provider records.</p>
    {error&&<div role="alert" className="notice">{error}</div>}
    {check?.state==='ready'?<>
      <label className="record">Choose one ID
        <select disabled={busy} value={method} onChange={e=>{setMethod(e.target.value);setConsent(false)}}>
          <option value="bvn">BVN</option><option value="nin">NIN</option>
        </select>
      </label>
      <label className="block my-4 text-sm"><input type="checkbox" disabled={busy} checked={consent} onChange={e=>setConsent(e.target.checked)}/> I consent to BytID checking my own {method.toUpperCase()}, liveness and face for this pilot. I authorize charges to Heritage, including possible unsuccessful lookup fees.</label>
      <button className="forward" disabled={busy||!consent} onClick={()=>submit(true)}>Start paid verification</button>
    </>:<>
      {check&&<p role="status" className="notice">{check.method?.toUpperCase()} · {messages[check.state]}</p>}
      {check?.first&&<details><summary>Original reference for support</summary><code className="break-all">{check.first}</code></details>}
      {check?.previous&&<details><summary>Previous reference for support</summary><code className="break-all">{check.previous}</code></details>}
      {check?.reference&&<>
        {!check.first&&<>
          <p>Recover the existing link below if available. Otherwise, you can request a new link. Use only the newest one.</p>
          <label className="block my-4 text-sm"><input type="checkbox" checked={replace} disabled={busy} onChange={e=>setReplace(e.target.checked)}/> I consent to a new {check.method?.toUpperCase()}, liveness and face check and authorize separate BytID charges.</label>
          <button className="forward" disabled={busy||!replace} onClick={()=>submit(true)}>Start new {check.method?.toUpperCase()} request</button>
        </>}
        <p>Give this reference only to BytID support. Ask for the existing hosted KYC request ID and access to the original link.</p>
        <code className="block break-all my-3 select-all">{check.reference}</code>
        <form onSubmit={async e=>{
          e.preventDefault();
          const id=String(new FormData(e.currentTarget).get('id')).trim();
          setBusy(true);setError('');
          try{setCheck(await api<Check>('identity/recover',{id}))}
          catch(e){setError(e instanceof Error?e.message:'Unable to check request.')}
          finally{setBusy(false)}
        }}>
          <label>BytID KYC request ID<input required name="id" maxLength={36} autoComplete="off" placeholder="Request ID only, never your BVN"/></label>
          <button className="alternate" disabled={busy}>Check existing request</button>
        </form>
      </>}
      {check?.retry&&<>
        <p>Check live Verification Links first. If a link exists, do not retry.</p>
        <label className="block my-4 text-sm"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> No new link appeared. I consent to retrying the paid {check.method?.toUpperCase()} and face check with the same reference.</label>
        <button className="forward" disabled={busy||!consent} onClick={()=>submit(true)}>Retry same request</button>
      </>}
      {check?.url&&<>
        <p>Scan privately with your phone camera. Do not share this code or show it to the board.</p>
        <QRCodeSVG className="mx-auto my-3" value={check.url} size={210} marginSize={4}/>
        <a className="underline" target="_blank" rel="noreferrer" href={check.url}>Open BytID on this device</a>
      </>}
      {check?.state==='pending'&&!check.url&&<p>Use the original BytID link to complete this check, then refresh here.</p>}
      {check?.state!=='verified'&&<button className="alternate" disabled={busy} onClick={()=>submit(false)}>Refresh status</button>}
    </>}
  </section>;
}