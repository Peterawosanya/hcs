import { ArrowRight } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { type Instalment } from './model';
import { useCustomer } from './useCustomer';
import { Review } from './UI';

export function Pay({ item }: { item: Instalment }) {
  const { next, setReview, blocked, processing, hidden } = useCustomer();
  return (
    <button
      className="primary"
      disabled={hidden || blocked || item.number !== next?.number}
      onClick={() => setReview(item)}
    >
      {hidden
        ? 'Show amounts to pay'
        : processing
          ? 'Processing'
          : blocked
            ? 'Payment paused'
            : 'Pay instalment'}{' '}
      <ArrowRight />
    </button>
  );
}
export function RepaymentReview() {
  const { review: item, setReview, setSchedule } = useCustomer();
  return item ? (
    <Review
      close={() => setReview(undefined)}
      move={{
        type: 'debit',
        channel: 'repayment',
        amount: item.amount,
        fee: 0,
        narration:
          'Loan instalment ' + item.number + ' · ' + formatDate(item.due),
      }}
      done={() =>
        setSchedule((list) =>
          list.map((i) =>
            i.number === item.number
              ? { ...i, paid: new Date().toISOString() }
              : i,
          ),
        )
      }
    />
  ) : null;
}
