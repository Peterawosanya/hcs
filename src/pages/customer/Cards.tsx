import { useState } from 'react';
import { formatNaira } from '@/lib/format';
import { useCustomer } from './useCustomer';
import { Row, MenuLink } from './UI';
export default function Cards() {
  const { card, setCard } = useCustomer();
  const [message, setMessage] = useState('');
  return (
    <div className="narrow stack">
      <h2>Debit card · •••• 0248</h2>
      <p>Sample card only. Changes here won’t affect a real card.</p>
      <Row title="Card status" value={card.frozen ? 'Frozen' : 'Active'} />
      <button
        className="soft"
        onClick={() => {
          setCard({ ...card, frozen: !card.frozen });
          setMessage(card.frozen ? 'Demo card unfrozen' : 'Demo card frozen');
        }}
      >
        {card.frozen ? 'Unfreeze' : 'Freeze'} card
      </button>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const limit = Number(new FormData(e.currentTarget).get('limit'));
          setCard({ ...card, limit });
          setMessage('Demo limit saved · ' + formatNaira(limit));
        }}
      >
        <label>
          Daily spending limit (₦)
          <input
            name="limit"
            type="number"
            min={0}
            max={1000000}
            required
            defaultValue={card.limit}
          />
        </label>
        <button className="primary">Save limit</button>
      </form>
      <p role="status">{message}</p>
      <MenuLink to="/app/profile">Account limits</MenuLink>
    </div>
  );
}
