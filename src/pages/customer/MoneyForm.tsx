import { useSearchParams } from 'react-router-dom';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Review, Row } from './UI';
import { formatNaira } from '@/lib/format';
import { useCustomer } from './useCustomer';
import type { Movement } from './model';

/** Native validation and a separate fee-inclusive confirmation for all money flows. */
export function MoneyForm({
  title,
  move,
  children,
  details,
  reset,
}: {
  title: string;
  move: Omit<Movement, 'amount'>;
  children: ReactNode;
  details?: ReactNode;
  reset: () => void;
}) {
  const [params] = useSearchParams();
  const {activity} = useCustomer();
  const previous = activity.find(t=>t.id===params.get('repeat') && t.channel===move.channel && t.status==='successful' && t.type==='debit');
  const [value, setValue] = useState(previous ? String(previous.amount) : '');
  const [review, setReview] = useState<Movement>();
  const { balance, money } = useCustomer();
  const wallet = ['withdrawal', 'deposit'].includes(move.channel);
  const min = wallet ? 500 : 100;
  const amount = Number(value);
  return (
    <form
      className="narrow stack"
      onSubmit={(e) => {
        e.preventDefault();
        setReview({ ...move, amount });
      }}
    >
      <Link className="line muted" to="/app/move">
        <ArrowLeft />
        All ways to move money
      </Link>
      <h2>{title}</h2>
      {previous && <p>Previous payment · {previous.narration}. Check all details before continuing.</p>}
      <p>Available · {money(balance)}. Use sample details only.</p>
      {children}
      <label>
        Amount (₦)
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step="0.01"
          required
          placeholder={'Minimum ' + formatNaira(min)}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      {wallet && (
        <div className="line wrap">
          {[5000, 10000, 50000].map((n) => (
            <button
              key={n}
              type="button"
              className="soft"
              onClick={() => setValue(String(n))}
            >
              {formatNaira(n)}
            </button>
          ))}
        </div>
      )}
      <div>
        <Row title="Fee" value={formatNaira(move.fee)} />
        <Row
          title={move.type === 'credit' ? 'You receive' : 'Total to pay'}
          value={formatNaira(amount + move.fee)}
        />
      </div>
      <button className="primary">Review {title.toLowerCase()}</button>
      {review && (
        <Review
          move={review}
          details={details}
          close={() => setReview(undefined)}
          done={() => {
            setValue('');
            reset();
          }}
        />
      )}
    </form>
  );
}
