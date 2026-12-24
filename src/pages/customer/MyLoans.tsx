import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatNaira } from '@/lib/format';
import { myLoans } from '@/data/customerDemo';
import { useCustomer } from './useCustomer';
import LoanPlanner from './LoanPlanner';
import { Dialog, Row } from './UI';

function Application({ close }: { close: () => void }) {
  const [review, setReview] = useState(false);
  const [amount, setAmount] = useState('');
  const [tenure, setTenure] = useState(6);
  const [purpose, setPurpose] = useState('');
  const { setApplications, announce } = useCustomer();
  const estimate = Math.round(
    (Number(amount) * (1 + 0.05 * (tenure / 12))) / tenure,
  );
  return (
    <Dialog title="Apply for a loan" close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!review) {
            setReview(true);
            return;
          }
          setApplications((a) => [
            ...a,
            purpose +
              ' · ' +
              formatNaira(Number(amount)) +
              ' over ' +
              tenure +
              ' months',
          ]);
          announce('Sample application saved');
          close();
        }}
      >
        {review ? (
          <div className="stack">
            <h2 aria-live="polite">Review your application</h2>
            <Row title="Amount" value={formatNaira(Number(amount))} />
            <Row title="Purpose" value={purpose} />
            <Row title="Term" value={tenure + ' months'} />
            <Row
              title="Estimated total before fees"
              value={formatNaira(
                Math.round(Number(amount) * 100 * (1 + (0.05 * tenure) / 12)) /
                  100,
              )}
            />
            <p>
              Fees, exact due dates and late-payment terms aren’t available in
              this preview. This is not a loan offer.
            </p>
            <button
              className="soft"
              type="button"
              onClick={() => setReview(false)}
            >
              Edit details
            </button>
          </div>
        ) : (
          <>
            <p>
              Sample limit {formatNaira(2000000)}. This estimate is illustrative.
            </p>
            <label>
              Amount (₦)
              <input
                type="number"
                required
                min={10000}
                max={2000000}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label>
              Term
              <select
                value={tenure}
                onChange={(e) => setTenure(Number(e.target.value))}
              >
                {[3, 6, 9, 12].map((m) => (
                  <option key={m} value={m}>
                    {m} months
                  </option>
                ))}
              </select>
            </label>
            <label>
              Purpose
              <input
                required
                minLength={4}
                pattern=".*\S.*"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value.trimStart())}
              />
            </label>
          </>
        )}
        <Row title="Estimated monthly payment" value={formatNaira(estimate)} />
        <button className="primary">
          {review ? 'Submit sample application' : 'Review application'}
        </button>
      </form>
    </Dialog>
  );
}
export default function MyLoans() {
  const { money, applications, hidden } = useCustomer();
  const [apply, setApply] = useState(false);
  return (
    <div className="spread">
      <LoanPlanner />
      <section className="stack">
        <button
          className="soft"
          disabled={hidden}
          onClick={() => setApply(true)}
        >
          Apply for a loan
        </button>
        {apply && <Application close={() => setApply(false)} />}
        {applications.map((a, i) => (
          <Row
            key={i}
            title={hidden ? 'Details hidden' : a}
            value="Sample application"
          />
        ))}
        <details>
          <summary>Original loan records</summary>
          {myLoans().map((l) => (
            <div key={l.id}>
              <Row title={l.id + ' · ' + l.purpose} value={l.status} />
              <Row
                title={
                  'Principal · ' +
                  l.tenureMonths +
                  ' months · ' +
                  l.interestRate +
                  '%'
                }
                value={money(l.amount)}
              />
              <Row title="Repaid" value={money(l.amountRepaid)} />
              <Row title="Remaining" value={money(l.amount - l.amountRepaid)} />
              <p>
                Next due {formatDate(l.nextDueDate)}. No detailed schedule
                supplied.
              </p>
            </div>
          ))}
        </details>
        <Link to="/app/transactions" className="accent">
          View activity
        </Link>
      </section>
    </div>
  );
}
