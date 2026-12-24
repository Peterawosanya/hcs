import { useState } from 'react';
import { useCustomer } from './useCustomer';
import { Activity } from './Activity';
import { Row } from './UI';
import { total } from './model';

export default function CustomerTransactions() {
  const { activity, money } = useCustomer();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [count, setCount] = useState(10);
  const [sent, setSent] = useState(false);
  const items = activity.filter(
    (t) =>
      (type === 'all' || t.type === type) &&
      [t.narration, t.reference, t.channel]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const settled = items.filter((t) => t.status === 'successful');
  return (
    <div className="narrow stack">
      <div className="fields">
        <label>
          Search activity
          <input
            type="search"
            placeholder="Name, reference or channel"
            value={query}
            onChange={(e) => {
              setCount(10);
              setQuery(e.target.value);
            }}
          />
        </label>
        <label>
          Filter
          <select
            value={type}
            onChange={(e) => {
              setCount(10);
              setType(e.target.value);
            }}
          >
            <option value="all">All activity</option>
            <option value="credit">Money in</option>
            <option value="debit">Money out</option>
          </select>
        </label>
      </div>
      <div>
        <Row
          title="Money in"
          value={money(total(settled.filter((i) => i.type === 'credit')))}
        />
        <Row
          title="Money out incl. fees"
          value={money(
            total(settled.filter((i) => i.type === 'debit')) +
              settled.reduce((sum, t) => sum + t.fee, 0),
          )}
        />
      </div>
      <Activity items={items.slice(0, count)} />
      {!items.length && (
        <button
          className="soft"
          onClick={() => {
            setQuery('');
            setType('all');
          }}
        >
          Clear filters
        </button>
      )}
      {items.length > count && (
        <button className="soft" onClick={() => setCount(count + 10)}>
          Show more
        </button>
      )}
      <button className="soft" onClick={() => setSent(true)}>
        Email PDF statement
      </button>
      {sent && (
        <p role="status">
          Statement request previewed. No email sent in demo mode.
        </p>
      )}
    </div>
  );
}
