import { useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Check, ArrowRight } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { type Instalment, sameDay, late } from './model';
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

/** Month picker with one tab stop. Selected day and due date are independent. */
export function Calendar({
  onSelect,
  selected,
}: {
  selected: Date;
  onSelect: (date: Date) => void;
}) {
  const { schedule, next, money, processing } = useCustomer();
  const y = selected.getFullYear(),
    m = selected.getMonth();
  const first = new Date(y, m, 1),
    count = new Date(y, m + 1, 0).getDate();
  const start = (first.getDay() + 6) % 7;
  const current = useRef<HTMLButtonElement>(null);
  const find = (date: Date) =>
    schedule.find((i) => sameDay(date, new Date(i.due)));
  const item = find(selected);
  function shift(offset: number) {
    const due = schedule.find((i) =>
      sameDay(
        new Date(new Date(i.due).getFullYear(), new Date(i.due).getMonth(), 1),
        new Date(y, m + offset, 1),
      ),
    );
    onSelect(due ? new Date(due.due) : new Date(y, m + offset, 1));
  }
  function keys(e: KeyboardEvent) {
    const step = (
      { ArrowDown: 7, ArrowUp: -7, ArrowRight: 1, ArrowLeft: -1 } as Record<
        string,
        number
      >
    )[e.key];
    if (!step && !['PageDown', 'PageUp'].includes(e.key)) return;
    e.preventDefault();
    if (step) onSelect(new Date(y, m, selected.getDate() + step));
    else shift(e.key === 'PageUp' ? -1 : 1);
    requestAnimationFrame(() => current.current?.focus());
  }
  return (
    <section className="calendar" aria-label="Repayment calendar">
      <div className="between">
        <h2 aria-live="polite">
          {first.toLocaleDateString('en-NG', {
            month: 'long',
            year: 'numeric',
          })}
        </h2>
        <div className="line">
          <button
            aria-label="Previous month"
            className="iconBtn"
            onClick={() => shift(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next month"
            className="iconBtn"
            onClick={() => shift(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div
        className="days"
        onKeyDown={keys}
        role="group"
        aria-label="Choose date, use arrow keys to change day"
      >
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: start }, (_, i) => (
          <span key={'pad' + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const d = new Date(y, m, i + 1),
            event = find(d),
            active = sameDay(selected, d);
          return (
            <button
              key={i}
              ref={active ? current : undefined}
              tabIndex={active ? 0 : -1}
              onClick={() => onSelect(d)}
              aria-current={sameDay(d, new Date()) ? 'date' : undefined}
              aria-pressed={active}
              aria-label={
                formatDate(d.toISOString()) +
                (event
                  ? event.paid
                    ? ', paid'
                    : processing && event === next
                      ? ', processing'
                      : late(event.due)
                        ? ', overdue'
                        : ', payment due'
                  : '')
              }
              className={event ? (event.paid ? 'paidDay' : 'dueDay') : ''}
            >
              {i + 1}
              {event?.paid && <Check />}
            </button>
          );
        })}
      </div>
      <div className="line legend">
        <span>Due</span>
        <span>Paid</span>
        <span>Today</span>
      </div>
      <div className="selection" aria-live="polite">
        <small>{formatDate(selected.toISOString())} · Estimated schedule</small>
        {item ? (
          <>
            <div className="between">
              <b>
                Instalment {item.number} of {schedule.length}
              </b>
              <strong>{money(item.amount)}</strong>
            </div>
            {item.paid ? (
              <p className="positive">Paid on {formatDate(item.paid)}</p>
            ) : item === next ? (
              <>
                {late(item.due) && !processing && (
                  <p className="danger">Overdue</p>
                )}
                <Pay item={item} />
              </>
            ) : (
              <p>Scheduled · Pay earlier instalments first.</p>
            )}
          </>
        ) : (
          <p>No repayment scheduled.</p>
        )}
      </div>
      {next && item !== next && (
        <button className="accent" onClick={() => onSelect(new Date(next.due))}>
          Jump to next payment
        </button>
      )}
    </section>
  );
}
export function Schedule() {
  const { next } = useCustomer();
  const [selected, select] = useState(() =>
    next ? new Date(next.due) : new Date(),
  );
  return <Calendar selected={selected} onSelect={select} />;
}

