import {useState, useEffect, useCallback} from 'react';
import {RefreshCw, ShieldCheck} from 'lucide-react';

type Case = {reference:string;method:string;created:number;status:string;mode:string};
const pending=['pending','checking'];
const group=(r:Case)=>r.status==='matched'?'Matched':pending.includes(r.status)?'Waiting':'Needs attention';

export default function Verifications(){
  const [input,setInput]=useState('');
  const [key,setKey]=useState('');
  const [rows,setRows]=useState<Case[]>([]);
  const [message,setMessage]=useState('');
  const [filter,setFilter]=useState('All');
  const [search,setSearch]=useState('');
  const [updated,setUpdated]=useState('');
  const [refresh,setRefresh]=useState(0);
  const lock=useCallback(()=>{
    setRows([]);setInput('');setKey('');setUpdated('');setSearch('');setFilter('All');setMessage('');
  },[]);
  useEffect(()=>{
    if(!key)return;
    const abort=new AbortController();
    async function load(){
      try{
        const r=await fetch('/api/verification/queue',{method:'POST',signal:abort.signal,
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:'{}'});
        if(abort.signal.aborted)return;
        if(r.status===403){lock();setMessage('Invalid or expired staff code.');return}
        if(!r.ok)throw Error();
        const data=await r.json();
        if(abort.signal.aborted)return;
        setRows(data.cases);setMessage('');setUpdated(new Date().toLocaleTimeString('en-GB'));
      }catch{if(!abort.signal.aborted)setMessage('Queue unavailable. Retry to refresh.')}
    }
    load();
    const timer=setInterval(load,15000);
    return ()=>{abort.abort();clearInterval(timer)};
  },[key,lock,refresh]);
  const visible=rows.filter(r=>(filter==='All'||filter===group(r)) &&
    [r.reference,r.method,r.mode,r.status].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  return <div className="space-y-5">
    <header><h1 className="font-display text-2xl font-bold">Verifications</h1>
      <p className="text-sm text-ink-soft">BytID sandbox · Synthetic attempts from the last hour. A match does not approve an account.</p></header>
    {message && <p role="alert">{message}</p>}
    {!key ? <form className="max-w-md bg-white p-6 rounded-2xl space-y-4" onSubmit={e=>{e.preventDefault();setKey(input.trim());setInput('')}}>
      <ShieldCheck className="text-brand-600"/><h2 className="font-bold">Staff access</h2>
      <label className="block text-sm">Local staff code<input className="mt-2 w-full border p-3 rounded-xl" type="password" autoComplete="off" value={input} onChange={e=>setInput(e.target.value)} required/></label>
      <button className="bg-ink text-white rounded-xl px-5 py-3">Unlock queue</button>
    </form> : <>
      <div className="flex gap-4 items-center text-sm"><span>{updated?'Updated '+updated:'Connecting…'}</span>
        <button onClick={()=>setRefresh(n=>n+1)} className="flex items-center gap-1"><RefreshCw size={15}/>Refresh</button>
        <button className="ml-auto underline" onClick={lock}>Lock</button></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {['All','Matched','Waiting','Needs attention'].map(label=><button key={label} aria-pressed={label===filter} onClick={()=>setFilter(label)}
          className={'rounded-2xl p-4 text-left text-sm '+(label===filter?'bg-ink text-white':'bg-white')}>
          {label}<strong className="block text-2xl mt-2">{rows.filter(r=>label==='All'||group(r)===label).length}</strong>
        </button>)}
      </div>
      <input type="search" aria-label="Filter attempts" placeholder="Search by reference, BVN, NIN or status" value={search} onChange={e=>setSearch(e.target.value)} className="w-full rounded-xl border p-3 text-sm"/>
      <div className="bg-white rounded-2xl overflow-auto"><table className="w-full text-sm text-left whitespace-nowrap">
        <thead><tr>{['Time (Lagos)','Reference','Record','Face check','Result'].map(t=><th className="p-4" key={t}>{t}</th>)}</tr></thead>
        <tbody>{visible.map(r=><tr className="border-t" key={r.reference}>
          <td className="p-4">{new Date(r.created).toLocaleTimeString('en-GB',{timeZone:'Africa/Lagos'})}</td>
          <td className="p-4 font-mono">{r.reference.slice(0,8)}</td><td className="p-4 uppercase">{r.method}</td>
          <td className="p-4">{r.mode}</td><td className={'p-4 font-bold '+(r.status==='matched'?'text-green-700':'text-brand-700')}>{r.status.replace('_',' ')}</td>
        </tr>)}</tbody></table>
        {!visible.length&&<p className="p-6 text-center">No attempts in this view.</p>}
      </div>
    </>}
  </div>;
}
