import {
  Component,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, X, ChevronRight } from 'lucide-react';
import { formatNaira, formatDateTime, randomRef } from '@/lib/format';
import type { Movement } from './model';
import { useCustomer } from './useCustomer';

export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
      else if (document.activeElement === document.body)
        document
          .querySelector<HTMLElement>('dialog[open] button, #customer-content')
          ?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={close}>
      <div className="between">
        <h2 id={id}>{title}</h2>
        <button
          aria-label="Close"
          type="button"
          className="iconBtn"
          onClick={close}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Balance() {
  const {
    balance,
    money,
    hidden,
    setHidden,
    unavailable,
    stale,
    asOf,
    announce,
  } = useCustomer();
  const [query, setQuery] = useSearchParams();
  const retry = () => {
    query.delete('state');
    setQuery(query);
  };
  if (unavailable)
    return (
      <div className="balance">
        <p role="status">Balance unavailable</p>
        <button className="accent" onClick={retry}>
          Retry balance
        </button>
      </div>
    );
  return (
    <div className="balance">
      <div className="line">
        <span>Available balance</span>
        <button
          type="button"
          aria-label={hidden ? 'Show balance' : 'Hide balance'}
          className="iconBtn"
          onClick={() => {
            setHidden(!hidden);
            announce(hidden ? 'Amounts visible' : 'Amounts hidden');
          }}
        >
          {hidden ? <EyeOff /> : <Eye />}
        </button>
      </div>
      <strong aria-live="polite" aria-atomic="true">
        {money(balance)}
      </strong>
      {stale && (
        <div className="between">
          <small>As of {formatDateTime(asOf)}</small>
          <button className="accent" onClick={retry}>
            Refresh
          </button>
        </div>
      )}
    </div>
  );
}

export function Row({ title, value }: { title: string; value: ReactNode }) {
  return (
    <div className="between rule">
      <span>{title}</span>
      <b>{value}</b>
    </div>
  );
}
export function MenuLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link to={to} className="between rule">
      <span className="line">{children}</span>
      <ChevronRight />
    </Link>
  );
}

export function Progress({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  return <progress aria-label={label} value={value} max={max} />;
}

/** Shared review gate. The calling view owns its form and its successful local update. */
export function Review({
  move,
  close,
  done,
  details,
}: {
  move: Movement;
  close: () => void;
  done?: () => void;
  details?: ReactNode;
}) {
  const { balance, record, money, blocked } = useCustomer();
  const [receipt, setReceipt] = useState('');
  const [id] = useState(() => randomRef('SIM'));
  const [failed, setFailed] = useState(false);
  const amount =
    move.type === 'credit' ? move.amount - move.fee : move.amount + move.fee;
  const after = balance + (move.type === 'credit' ? amount : -amount);
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (receipt) action.current?.focus();
  }, [receipt]);
  function confirm() {
    const result = record(id, move);
    if (!result) {
      setFailed(true);
      return;
    }
    done?.();
    setReceipt(result.reference);
  }
  return (
    <Dialog title={receipt ? 'Demo complete' : 'Review details'} close={close}>
      {receipt ? (
        <div className="stack">
          <p className="line positive" role="status">
            <CheckCircle2 />
            {formatNaira(amount)} · {move.narration}
          </p>
          <Row title="Reference" value={receipt} />
          <p>No real funds moved.</p>
          <button
            type="button"
            ref={action}
            className="primary"
            onClick={close}
          >
            Done
          </button>
        </div>
      ) : (
        <div className="stack">
          <p>{move.narration}</p>
          {details}
          <div>
            <Row title="Amount" value={formatNaira(move.amount)} />
            <Row title="Fee" value={formatNaira(move.fee)} />
            <Row
              title={move.type === 'credit' ? 'You receive' : 'Total to pay'}
              value={formatNaira(amount)}
            />
            {after >= 0 && <Row title="Balance after" value={money(after)} />}
          </div>
          {after < 0 ? (
            <p role="alert">
              Your balance is too low.{' '}
              <Link
                className="accent"
                to="/app/wallet?deposit=1"
                onClick={close}
              >
                Add money
              </Link>
            </p>
          ) : failed ? (
            <p role="alert">
              Unable to complete this demo. Close and check activity.
            </p>
          ) : (
            <p>
              {blocked
                ? 'Payments are paused. Check your connection and account status.'
                : 'Simulation only. No real funds will move.'}
            </p>
          )}
          <div className="line">
            <button type="button" className="soft" onClick={close}>
              Back
            </button>
            <button
              className="primary"
              type="button"
              disabled={after < 0 || failed || blocked}
              onClick={confirm}
            >
              Confirm {formatNaira(amount)}
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function Skeleton() {
  return (
    <div role="status" className="skeleton">
      <span className="sr-only">Loading your account</span>
      <b />
      <b />
      {[0, 1, 2, 3].map((i) => (
        <div className="line" key={i}>
          <i />
          <b />
          <b />
        </div>
      ))}
    </div>
  );
}
export function Notice({
  state,
  retry,
  subject = 'account',
}: {
  state: string;
  retry: () => void;
  subject?: string;
}) {
  if (state === 'loading') return <Skeleton />;
  return (
    <div className="stack">
      <h2 role="status">
        {state === 'empty'
          ? 'Nothing to show yet'
          : state === 'unavailable'
            ? 'Service temporarily unavailable'
            : 'We couldn’t load this page'}
      </h2>
      <p>
        {state === 'empty'
          ? 'Your ' + subject + ' details will appear here when available.'
          : 'Check your connection or try again later.'}
      </p>
      <div className="line">
        <button className="primary" onClick={retry}>
          {state === 'empty' ? 'Refresh' : 'Try again'}
        </button>
        <Link className="soft" to="/app">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
export class PageBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <Notice state="error" retry={() => window.location.reload()} />
    ) : (
      this.props.children
    );
  }
}
