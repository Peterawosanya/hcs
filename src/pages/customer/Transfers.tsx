import { useCustomer } from './useCustomer';
import { useSearchParams } from 'react-router-dom';
import { beneficiaries as BENEFICIARIES } from './repeat';
import { useState } from 'react';
import { MoneyForm } from './MoneyForm';
import { Row } from './UI';


export default function Transfers() {
  const [params] = useSearchParams();
  const {activity} = useCustomer();
  const prior = activity.find(t=>t.id===params.get('repeat') && t.channel==='transfer' && t.type==='debit');
  const match = BENEFICIARIES.findIndex(b=>prior?.narration==='Transfer to '+b.name);
  const [mode, setMode] = useState(match>=0?'saved':'heritage');
  const [person, setPerson] = useState(Math.max(0,match));
  const [account, setAccount] = useState('0000000123');
  const [bank, setBank] = useState('GTBank');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState('');
  const saved = mode === 'saved';
  const recipient = BENEFICIARIES[person];
  const name = saved ? recipient.name : mode === 'bank' ? bank : 'Heritage';
  return (
    <MoneyForm
      title="Transfer"
      move={{
        type: 'debit',
        channel: 'transfer',
        narration: 'Transfer to ' + name,
        fee: mode === 'bank' ? 50 : 0,
      }}
      details={
        <>
          <Row
            title="Recipient"
            value={saved ? recipient.bank + ' · ' + recipient.account : account}
          />
          {note && <Row title="Note" value={note} />}
        </>
      }
      reset={() => {
        setPin('');
        setNote('');
        setAccount('0000000123');
      }}
    >
      <label>
        Send to
        <select
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            setAccount('0000000123');
            setPin('');
          }}
        >
          <option value="heritage">New Heritage account</option>
          <option value="bank">Another bank</option>
          <option value="saved">Saved beneficiary</option>
        </select>
      </label>
      {mode === 'bank' && (
        <label>
          Bank
          <select value={bank} onChange={(e) => setBank(e.target.value)}>
            {[
              'GTBank',
              'Access Bank',
              'Zenith Bank',
              'UBA',
              'First Bank',
              'Kuda MFB',
              'Opay',
            ].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
      )}
      {saved ? (
        <label>
          Beneficiary
          <select
            value={person}
            onChange={(e) => setPerson(Number(e.target.value))}
          >
            {BENEFICIARIES.map((p, i) => (
              <option key={p.account} value={i}>
                {p.name} · {p.bank}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label>
          Account number
          <input
            inputMode="numeric"
            required
            pattern="[0-9]{10}"
            maxLength={10}
            placeholder="10 digits"
            readOnly={__BOARD_DEMO__}
          value={account}
            onChange={(e) => setAccount(e.target.value)}
          />
        </label>
      )}
      <label>
        Note (optional)
        <input
          maxLength={100}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <label>
        Demo PIN · use 1234
        <input
          autoComplete="off"
          type="text"
          inputMode="numeric"
          required
          pattern="1234" title="Use demo PIN 1234"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin('1234'.startsWith(e.target.value) ? e.target.value : '')}
        />
      </label>
    </MoneyForm>
  );
}
