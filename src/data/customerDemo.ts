import { customers, loans, savingsPlans, transactions, notifications } from './mock';
import type { CustomerNotification, Loan, SavingsPlan, Transaction } from './types';

// The signed-in demo customer used across the customer portal.
export const demoCustomer = customers[0];

export const myTransactions = (): Transaction[] =>
  transactions.filter((t) => t.customerId === demoCustomer.id).slice(0, 30);

export const myLoans = (): Loan[] => loans.filter((l) => l.customerId === demoCustomer.id);

export const mySavings = (): SavingsPlan[] => savingsPlans.filter((p) => p.customerId === demoCustomer.id);

export const myNotifications = (): CustomerNotification[] => notifications;

export const upcomingRepayment = (): { loan: Loan; amount: number; dueInDays: number } | null => {
  const active = myLoans().find((l) => l.status === 'active' || l.status === 'overdue');
  if (!active) return null;
  const monthly = (active.amount * (1 + (active.interestRate / 100) * (active.tenureMonths / 12))) / active.tenureMonths;
  const dueInDays = Math.max(
    0,
    Math.ceil((+new Date(active.nextDueDate) - Date.now()) / 86_400_000),
  );
  return { loan: active, amount: Math.round(monthly), dueInDays };
};
