import { useState } from 'react';
import type { Transaction } from '@/data/types';
import { formatDateTime } from '@/lib/format';
import { dayLabel } from './model';
import { useCustomer } from './useCustomer';
import { Dialog, Row } from './UI';

export function Activity({ items }: { items: Transaction[] }) {
  const { money } = useCustomer();
  const [item, select] = useState<Transaction>();
  const [sent, setSent] = useState(false);
  if (!items.length) return <p>No activity to show.</p>;
  return (
    <>
      <ol className="past">
        {items.map((t) => (
          <li className="event" key={t.id}>
            <time dateTime={t.createdAt}>{dayLabel(t.createdAt)}</time>
            <i aria-hidden />
            <button
              className="between"
              onClick={() => {
                select(t);
                setSent(false);
              }}
            >
              <span>
                {t.narration}
                {t.status !== 'successful' && <small>{t.status}</small>}
              </span>
              <strong className={t.type === 'credit' ? 'positive' : ''}>
                {t.type === 'credit' ? '+' : '−'}
                {money(t.amount)}
              </strong>
            </button>
          </li>
        ))}
      </ol>
      {item && (
        <Dialog title="Transaction details" close={() => select(undefined)}>
          <p>{item.narration}</p>
          <Row
            title={item.type === 'credit' ? 'Money in' : 'Money out'}
            value={money(item.amount)}
          />
          <Row title="Fee" value={money(item.fee)} />
          <Row title="Status" value={item.status} />
          <Row title="Channel" value={item.channel} />
          <Row title="Date" value={formatDateTime(item.createdAt)} />
          <Row title="Reference" value={item.reference} />
          <button className="soft" onClick={() => setSent(true)}>
            Email receipt
          </button>
          {sent && <p role="status">Demo only. No email sent.</p>}
        </Dialog>
      )}
    </>
  );
}
