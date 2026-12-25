import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { MoneyForm } from './MoneyForm';
import { useCustomer } from './useCustomer';
import { MenuLink } from './UI';
export default function Wallet() {
  const [query] = useSearchParams();
  const [withdraw, setWithdraw] = useState(query.get('flow') === 'withdraw');
  const [source, setSource] = useState(withdraw ? 'Linked bank account' : 'Bank transfer');
  const { profile } = useCustomer();
  const sources = withdraw
    ? ['Linked bank account', 'HCS agent cash-out']
    : ['Bank transfer', 'HCS agent', 'Debit card'];
  const title = withdraw ? 'Withdrawal' : 'Deposit';
  return (
    <MoneyForm
      title={title}
      move={{
        type: withdraw ? 'debit' : 'credit',
        channel: withdraw ? 'withdrawal' : 'deposit',
        fee: 0,
        narration: title + ' · ' + source,
      }}
      reset={() => {}}
    >
      <MenuLink to="/app/accounts">Heritage · {profile.accountId}</MenuLink>
      <label>
        Direction
        <select
          value={title}
          onChange={() => {
            setWithdraw(!withdraw);
            setSource(withdraw ? 'Bank transfer' : 'Linked bank account');
          }}
        >
          <option>Deposit</option>
          <option>Withdrawal</option>
        </select>
      </label>
      <label>
        Method
        <select value={source} onChange={(e) => setSource(e.target.value)}>
          {sources.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
    </MoneyForm>
  );
}
