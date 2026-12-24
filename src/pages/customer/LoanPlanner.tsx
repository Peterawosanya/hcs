import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { formatDate, formatNaira } from '@/lib/format';
import { late, total } from './model';
import { useCustomer } from './useCustomer';
import { Pay } from './Repayments';

export default function LoanPlanner() {
  const { schedule, next, remaining, money, hidden, processing } = useCustomer();
  const [index, select] = useState(()=>next ? schedule.indexOf(next) : schedule.length-1);
  const [offset, setOffset] = useState(0);
  const [extra, setExtra] = useState('');
  const item = schedule[index];
  if (!item) return <p>No repayment schedule available.</p>;
  const date = new Date(item.due);
  const day = (delta:number)=>new Date(date.getFullYear(),date.getMonth(),date.getDate()+delta,12);
  const count = schedule.filter(i=>i.paid).length;
  const principal = total(schedule);
  const paid = principal-remaining;
  const after = total(schedule.slice(index+1));
  const now = new Date();
  const days = Math.round((day(0).getTime()-new Date(now.getFullYear(),now.getMonth(),now.getDate(),12).getTime())/86400000);
  const status = item.paid ? 'Paid' : item===next && processing ? 'Processing' : late(item.due) ? 'Overdue' : item===next ? 'Next payment' : 'Scheduled';
  function choose(i:number) {
    select(i);
    setOffset(0);
  }
  function remind() {
    if (!next) return;
    const d = new Date(next.due);
    const dateKey = [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('');
    const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
    const event = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Heritage//Planner//EN',
      'BEGIN:VEVENT','UID:heritage-'+dateKey+'@local','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+dateKey,
      'SUMMARY:Heritage estimated repayment','BEGIN:VALARM','TRIGGER:-PT12H','ACTION:DISPLAY',
      'DESCRIPTION:Check your payment date','END:VALARM','END:VEVENT','END:VCALENDAR',''];
    const url = URL.createObjectURL(new Blob([event.join('\r\n')],{type:'text/calendar'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='Heritage-reminder.ics';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function download() {
    const rows = schedule.map(i=>[i.number,formatDate(i.due),i.amount,i.paid ? formatDate(i.paid) : 'Unpaid'].join(','));
    const url = URL.createObjectURL(new Blob([['Estimated instalment,Due date,Amount NGN,Sample payment date',...rows].join('\r\n')],{type:'text/csv'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='Heritage-estimated-schedule.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="planner">
    <div className="wealth">
      <div className="between">Outstanding balance <b>{Math.round(paid/principal*100)}% repaid</b></div>
      <strong>{money(remaining)}</strong>
      <progress value={paid} max={principal} aria-label="Amount repaid"/>
      <small>{money(paid)} of {money(principal)} · {count} of {schedule.length} paid</small>
    </div>
    <div className="between month">
      <button aria-label="Previous instalment" disabled={!index} onClick={()=>choose(index-1)}><ChevronLeft/></button>
      <b aria-live="polite">{date.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b>
      <button aria-label="Next instalment" disabled={index===schedule.length-1} onClick={()=>choose(index+1)}><ChevronRight/></button>
    </div>
    <div className="week" role="group" aria-label="Repayment calendar">
      {[-3,-2,-1,0,1,2,3].map(delta=>{
        const d=day(delta);
        return <button key={delta} aria-pressed={offset===delta} onClick={()=>setOffset(delta)}
          aria-label={formatDate(d.toISOString())+(delta===0?' '+status:'')}
          className={delta===0 ? item.paid?'settled':'paymentDay':''}>
          {d.toLocaleDateString('en-GB',{weekday:'short'})}<b>{d.getDate()}</b>
          <span>{delta===0 ? item.paid?'✓':'●':'·'}</span>
        </button>;
      })}
    </div>
    <div className="between"><small>Estimated schedule</small>
      {next && (item!==next || offset!==0) && <button className="accent" onClick={()=>choose(schedule.indexOf(next))}>Next payment ↗</button>}
    </div>
    <div aria-live="polite">
      {offset!==0 ? <p>{formatDate(day(offset).toISOString())} · No payment scheduled</p> : <>
        <div className="fact">Instalment {index+1} of {schedule.length}<b>{status}</b></div>
        <div className="fact">{formatDate(item.due)}{!item.paid && days>=0 && (days===0?' · Today':' · in '+days+'d')}<b>{money(item.amount)}</b></div>
        <div className="fact">Balance after instalment<b>{money(after)}</b></div>
        <div className="fact">Final scheduled payment<b>{formatDate(schedule[schedule.length-1].due)}</b></div>
        {item.paid && <p>Paid on {formatDate(item.paid)}</p>}
        {item===next && <Pay item={item}/>}
      </>}
    </div>
    {next && <button className="line accent" onClick={remind}>Add next due date to calendar ↗</button>}
    {!next && <p className="positive">All instalments paid</p>}
    <details><summary>All {schedule.length} instalments</summary>
      {schedule.map((i,n)=><button key={i.number} className="fact" onClick={()=>{choose(n);document.querySelector('.planner')?.scrollIntoView({block:'start'})}}>
        {formatDate(i.due)} · {i.paid?'Paid':late(i.due)?'Overdue':'Due'}<b>{money(i.amount)}</b>
      </button>)}
      <button className="line accent" disabled={hidden} onClick={download}><Download/>Download estimated schedule</button>
    </details>
    {next && !hidden && <details><summary>Explore an extra payment</summary>
      <label>Extra amount (₦)<input inputMode="decimal" value={extra} onChange={e=>setExtra(e.target.value)}/></label>
      <p>{/^\d+(\.\d{1,2})?$/.test(extra) && +extra>0 && +extra<=remaining ? 'Estimated balance '+formatNaira(Math.round((remaining-Number(extra))*100)/100) : 'Enter an amount up to '+money(remaining)}.</p>
      <small>Illustration only. Interest adjustments and settlement fees are excluded.</small>
    </details>}
  </div>;
}
