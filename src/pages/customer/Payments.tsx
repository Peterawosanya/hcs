import {useCustomer} from './useCustomer';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Zap, Tv, Smartphone, Wifi } from 'lucide-react';
import { MoneyForm } from './MoneyForm';
import { Row } from './UI';
const BILLS = [
  {
    id: 'electricity',
    label: 'Electricity (IKEDC / EKEDC)',
    icon: Zap,
    providers: ['IKEDC Prepaid', 'IKEDC Postpaid', 'EKEDC Prepaid'],
    fields: 'Meter number',
  },
  {
    id: 'tv',
    label: 'TV subscription',
    icon: Tv,
    providers: ['DSTV', 'GOTV', 'Startimes'],
    fields: 'Smartcard number',
  },
  {
    id: 'airtime',
    label: 'Airtime',
    icon: Smartphone,
    providers: ['MTN', 'Airtel', 'Glo', '9mobile'],
    fields: 'Phone number',
  },
  {
    id: 'data',
    label: 'Data bundle',
    icon: Wifi,
    providers: ['MTN Data', 'Airtel Data', 'Glo Data'],
    fields: 'Phone number',
  },
];

export default function Payments() {
  const [query] = useSearchParams();
  const {activity} = useCustomer();
  const last = activity.find(t=>t.id===query.get('repeat') && t.channel==='bill');
  const previous = last?.narration.split(' · ')[0];
  const [bill, setBill] = useState(
    () => BILLS.find((b) => b.id === query.get('service') || b.providers.includes(previous ?? '') || b.label.startsWith(last?.narration ?? '---')) ?? BILLS[0],
  );
  const [provider, setProvider] = useState(previous && bill.providers.includes(previous) ? previous : bill.providers[0]);
  const [number, setNumber] = useState('00000000123');
  return (
    <MoneyForm
      title="Payment"
      move={{
        type: 'debit',
        channel: 'bill',
        fee: 0,
        narration: provider + ' · ' + bill.label,
      }}
      details={<Row title={bill.fields} value={number} />}
      reset={() => setNumber('00000000123')}
    >
      <label>
        Service
        <select
          value={bill.id}
          onChange={(e) => {
            const next = BILLS[e.target.selectedIndex];
            setBill(next);
            setProvider(next.providers[0]);
            setNumber('00000000123');
          }}
        >
          {BILLS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Provider
        <select value={provider} onChange={(e) => setProvider(e.target.value)}>
          {bill.providers.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label>
        {bill.fields}
        <input
          required
          pattern=".{6,}"
          inputMode="numeric"
          minLength={6}
          readOnly={__BOARD_DEMO__}
          value={number}
          onChange={(e) => setNumber(e.target.value.trim())}
        />
      </label>
    </MoneyForm>
  );
}
