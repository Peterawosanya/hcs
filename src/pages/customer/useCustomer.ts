import { createContext, useContext, useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { demoCustomer } from '@/data/customerDemo';
import { formatNaira, randomRef } from '@/lib/format';
import {
  demoSnapshot,
  total,
  type Instalment,
  type Movement,
  type Goal,
} from './model';
import type { Transaction } from '@/data/types';

export function useCustomerState() {
  const { simulatedBalance: balance, applyBalanceDelta, simulated } = useApp();
  const [seed] = useState(() => demoSnapshot());
  const [query] = useSearchParams();
  const scenario = import.meta.env.DEV ? query.get('state') : null;
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  const unavailable =
    scenario === 'balance-unavailable' || !Number.isFinite(balance);
  const stale = scenario === 'stale';
  const processing = scenario === 'processing';
  const blocked =
    offline || scenario === 'offline' || unavailable || stale || processing;
  const [review, setReview] = useState<Instalment>();
  const [ledger, setSchedule] = useState(seed.schedule);
  const schedule = ledger.map((i) =>
    scenario === 'overdue' && i.number === 4
      ? { ...i, due: new Date(Date.now() - 86400000).toISOString() }
      : i,
  );
  const [activity, setActivity] = useState(seed.activity);
  const [goals, setGoals] = useState<Goal[]>(seed.goals);
  const [notices, setNotices] = useState(seed.notices);
  const [profile, setProfile] = useState(demoCustomer);
  const [hidden, setHidden] = useState(false);
  const [prefs, setPrefs] = useState({
    'Push notifications': true,
    'SMS alerts': true,
    'Email summaries': true,
  });
  const [card, setCard] = useState({ frozen: false, limit: 50000 });
  const [applications, setApplications] = useState<string[]>([]);
  const [status, announce] = useState('');
  const unpaid = schedule.filter((i) => !i.paid);
  const next = unpaid[0];
  const lastRequest = useRef('');
  const money = (amount: number) => (hidden ? '••••••' : formatNaira(amount));
  function record(id: string, move: Movement) {
    const debit = move.amount + move.fee;
    if (
      !simulated ||
      blocked ||
      !Number.isFinite(debit) ||
      move.amount <= 0 ||
      move.fee < 0 ||
      lastRequest.current === id ||
      (move.type === 'debit' && balance < debit)
    )
      return false;
    lastRequest.current = id;
    const entry: Transaction = {
      ...move,
      id,
      customerId: profile.id,
      customerName: profile.name,
      createdAt: new Date().toISOString(),
      reference: randomRef('HCS'),
      status: 'successful',
    };
    const delta = move.type === 'credit' ? move.amount - move.fee : -debit;
    applyBalanceDelta(
      (Math.round(balance * 100) + Math.round(delta * 100)) / 100 - balance,
    );
    setActivity((list) => [entry, ...list]);
    announce('Demo complete. Available balance ' + money(balance + delta));
    return entry;
  }
  return {
    simulated,
    scenario,
    unavailable,
    stale,
    processing,
    blocked,
    asOf: seed.asOf,
    offline: offline || scenario === 'offline',
    review,
    setReview,
    balance,
    record,
    activity,
    schedule,
    setSchedule,
    next,
    remaining: total(unpaid),
    goals,
    setGoals,
    notices,
    setNotices,
    hidden,
    setHidden,
    money,
    profile,
    setProfile,
    prefs,
    setPrefs,
    card,
    setCard,
    applications,
    setApplications,
    status,
    announce,
  };
}
export const CustomerContext = createContext<ReturnType<
  typeof useCustomerState
> | null>(null);
export function useCustomer() {
  const value = useContext(CustomerContext);
  if (!value) throw Error('Customer layout required');
  return value;
}
