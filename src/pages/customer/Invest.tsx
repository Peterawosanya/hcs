import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatDate, formatNaira } from '@/lib/format';
import { useCustomer } from './useCustomer';

export default function Invest() {
  const { hidden } = useCustomer();
  const [input, setInput] = useState('100000');
  const amount = Number(input);
  const valid = /^\d+(\.\d{1,2})?$/.test(input) && amount > 0 && amount <= Number.MAX_SAFE_INTEGER / 104;
  const principal = Math.round(amount * 100);
  const earnings = Math.round(principal * 4 / 100);
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth() + 5, 0);
  end.setDate(Math.min(today.getDate(), end.getDate()));
  return <section className="narrow stack">
    <div className="wealth">
      <div className="between">Heritage Invest <TrendingUp /></div>
      <strong>4% <span>in 4 months</span></strong>
      <small>Target return over the full term</small>
    </div>
    <div>
      <h2>Estimate your return</h2>
      <p>Illustration only. Investing is currently unavailable.</p>
    </div>
    {!hidden && <>
      <label>Investment amount (₦)
        <input inputMode="decimal" value={input} onChange={e=>setInput(e.target.value)}
          aria-invalid={!valid} aria-describedby="estimate" />
      </label>
      <div className="picks">{[50000,100000,500000].map(v=>
        <button key={v} aria-pressed={amount===v} onClick={()=>setInput(String(v))}>{formatNaira(v)}</button>)}</div>
      <div id="estimate" aria-live="polite">
        {valid ? <>
          <div className="fact">Target earnings <b>{formatNaira(earnings/100)}</b></div>
          <div className="fact">Estimated maturity value <b>{formatNaira((principal+earnings)/100)}</b></div>
          <div className="fact">If started today, ends <b>{formatDate(end.toISOString())}</b></div>
        </> : <p>Enter a positive amount with up to two decimal places.</p>}
      </div>
    </>}
    <details><summary>Review terms and risks</summary>
      <p>The 4% target is unconfirmed and applies once over four months. Values exclude fees and taxes. Returns are not guaranteed and capital may be at risk.</p>
      <p>Provider, minimum amount, withdrawal rules and payout terms are pending confirmation.</p>
    </details>
  </section>;
}
