import {
  upcomingRepayment,
  mySavings,
  myTransactions,
  myNotifications,
} from '@/data/customerDemo';
import type { Transaction, SavingsPlan } from '@/data/types';

export type Instalment = {
  number: number;
  due: string;
  amount: number;
  paid?: string;
};
export type Movement = Pick<
  Transaction,
  'type' | 'narration' | 'amount' | 'channel' | 'fee'
>;
export type Goal = Pick<
  SavingsPlan,
  'id' | 'name' | 'target' | 'balance' | 'frequency'
> & { planned?: { amount: number; date: string } };
export const sameDay = (a: Date, b: Date) =>
  a.toDateString() === b.toDateString();
export const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
export const total = (items: { amount: number }[]) =>
  items.reduce((sum, item) => sum + item.amount, 0);

// Illustration only. Never infer a contractual schedule from a monthly average.
export function demoSnapshot(now = new Date()) {
  const repayment = upcomingRepayment();
  const schedule: Instalment[] = [];
  if (repayment) {
    const {loan, amount} = repayment;
    const anchor = new Date(loan.nextDueDate);
    // Illustrative monthly slots only. Preserve the fixture totals and next payment.
    const paid = Math.min(loan.tenureMonths - 1, Math.ceil(loan.amountRepaid / amount));
    let previous = loan.amountRepaid;
    let remaining = loan.amount - previous;
    for (let i = 0; i < loan.tenureMonths; i++) {
      const month = anchor.getMonth() + i - paid;
      const end = new Date(anchor.getFullYear(), month + 1, 0);
      const due = new Date(anchor.getFullYear(), month,
        Math.min(anchor.getDate(), end.getDate()), 12).toISOString();
      const settled = i < paid;
      const value = settled ? Math.round(previous / (paid - i))
        : i === loan.tenureMonths - 1 ? remaining : Math.min(remaining, amount);
      if (settled) previous -= value;
      else remaining -= value;
      if (value > 0) schedule.push({number:i+1, due, amount:value, paid:settled ? (due < now.toISOString() ? due : now.toISOString()) : undefined});
    }
  }
  const goals: Goal[] = mySavings();
  const activity = myTransactions();
  const notices = myNotifications();
  return { schedule, goals, activity, notices, asOf: now.toISOString() };
}
export function upcoming(schedule: Instalment[], goals: Goal[]) {
  const loans = schedule
    .filter((item) => !item.paid)
    .map((item) => ({
      id: 'loan' + item.number,
      date: item.due,
      amount: item.amount,
      title: 'Loan · ' + item.number + ' of ' + schedule.length,
      item,
    }));
  const plans = goals.flatMap((g) =>
    g.planned && g.target > g.balance
      ? [
          {
            id: g.id,
            date: g.planned.date,
            amount: Math.min(g.planned.amount, g.target - g.balance),
            title: 'Save · ' + g.name,
            item: undefined,
          },
        ]
      : [],
  );
  return [...loans, ...plans].sort((a, b) => a.date.localeCompare(b.date));
}

/** Calculate in integer kobo. Keep account amounts in the original naira representation. */
export function projectBalance(
  balance: number,
  events: ReturnType<typeof upcoming>,
) {
  let kobo = Math.round(balance * 100);
  return events
    .map((event) => {
      kobo -= Math.round(event.amount * 100);
      return { ...event, after: kobo / 100 };
    })
    .reverse();
}
export function late(iso: string, now = new Date()) {
  const due = new Date(iso);
  return due < now && !sameDay(due, now);
}

