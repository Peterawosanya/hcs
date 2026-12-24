import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Balance, MenuLink, Row } from './UI';
import { Activity } from './Activity';
import { useCustomer } from './useCustomer';
export default function MyAccounts() {
  const { activity, profile, goals, money } = useCustomer();
  const [status, setStatus] = useState('');
  return (
    <div className="narrow stack">
      <Balance />
      <button
        className="line"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(profile.accountId);
            setStatus('Account number copied');
          } catch {
            setStatus('Copy unavailable. Select the number manually.');
          }
        }}
      >
        {profile.accountId} <Copy /> Copy number
      </button>
      <span role="status">{status}</span>
      <MenuLink to="/app/wallet">Add or withdraw money</MenuLink>
      <div>
        <Row
          title="Total savings"
          value={money(goals.reduce((sum, g) => sum + g.balance, 0))}
        />
        {goals.map((g) => (
          <Row key={g.id} title={g.name} value={money(g.balance)} />
        ))}
      </div>
      <MenuLink to="/app/transactions">Activity and statements</MenuLink>
      <Activity items={activity.slice(0, 4)} />
    </div>
  );
}
