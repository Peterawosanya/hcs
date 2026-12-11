import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  Receipt,
  PiggyBank,
  Landmark,
  Eye,
  EyeOff,
  Copy,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Button, Card, CardHeader, SimulatedNote, statusTone } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { demoCustomer, myLoans, mySavings, myTransactions, upcomingRepayment } from '@/data/customerDemo';
import { formatDate, formatNaira, relativeTime } from '@/lib/format';

const CHART_TIP = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid rgba(0,0,0,0.06)',
    boxShadow: '0 12px 40px rgba(23,23,23,0.14)',
    fontSize: 12,
  },
};

// Balance trend built from a stable baseline plus the recent credit/debit flow.
const balanceTrend = [
  { day: 'Mon', balance: 312_000 },
  { day: 'Tue', balance: 385_500 },
  { day: 'Wed', balance: 364_200 },
  { day: 'Thu', balance: 402_800 },
  { day: 'Fri', balance: 448_000 },
  { day: 'Sat', balance: 431_250 },
  { day: 'Sun', balance: 486_250 },
];

export default function CustomerHome() {
  const navigate = useNavigate();
  const { simulatedBalance, toast } = useApp();
  const [showBalance, setShowBalance] = useState(true);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 600);
    return () => window.clearTimeout(t);
  }, []);

  const txns = myTransactions().slice(0, 5);
  const savings = mySavings();
  const loansActive = myLoans().filter((l) => l.status === 'active' || l.status === 'overdue');
  const savingsTotal = savings.reduce((s, p) => s + p.balance, 0);
  const next = upcomingRepayment();

  const quickActions = [
    { label: 'Transfer', icon: Send, to: '/app/transfers' },
    { label: 'Deposit', icon: ArrowDownLeft, to: '/app/wallet' },
    { label: 'Withdraw', icon: ArrowUpRight, to: '/app/wallet' },
    { label: 'Bills', icon: Receipt, to: '/app/payments' },
    { label: 'Save', icon: PiggyBank, to: '/app/savings' },
    { label: 'Loans', icon: Landmark, to: '/app/loans' },
  ];

  return (
    <div className="space-y-5">
      {/* Hero balance card */}
      <div className="relative overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-card md:p-8 animate-fade-up">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-white/60">Good day, {demoCustomer.name.split(' ')[0]}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-white/40">Available balance</p>
            </div>
            <button
              onClick={() => setShowBalance((s) => !s)}
              className="rounded-lg bg-white/10 p-2 text-white/70 transition hover:bg-white/20"
              aria-label={showBalance ? 'Hide balance' : 'Show balance'}
            >
              {showBalance ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-4 font-display text-3xl font-bold tracking-tight md:text-4xl">
            {showBalance ? formatNaira(simulatedBalance) : '₦ ••••••'}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-xs">
              {demoCustomer.accountId}
              <button
                className="ml-2 align-middle text-white/60 transition hover:text-white"
                onClick={() => {
                  navigator.clipboard?.writeText(demoCustomer.accountId).catch(() => {});
                  setCopied(true);
                  toast('success', 'Account number copied');
                  window.setTimeout(() => setCopied(false), 2000);
                }}
                aria-label="Copy account number"
              >
                {copied ? <CheckCircle2 className="inline h-3.5 w-3.5" /> : <Copy className="inline h-3.5 w-3.5" />}
              </button>
            </span>
            <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs">Heritage Credit Solution · 058</span>
            <Badge tone="orange">KYC Tier {demoCustomer.kycTier}</Badge>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {quickActions.map((a) => (
          <button
            key={a.label}
            onClick={() => navigate(a.to)}
            className="group flex flex-col items-center gap-2 rounded-xl border border-black/5 bg-white p-3.5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
              <a.icon className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-semibold text-ink-soft">{a.label}</span>
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Savings balance</p>
            <PiggyBank className="h-4 w-4 text-success-500" />
          </div>
          <p className="mt-2 font-display text-xl font-bold text-ink">{showBalance ? formatNaira(savingsTotal) : '₦ ••••••'}</p>
          <p className="mt-1 text-xs text-ink-muted">{savings.length} active plan{savings.length === 1 ? '' : 's'}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Active loans</p>
            <Landmark className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-2 font-display text-xl font-bold text-ink">{loansActive.length}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {formatNaira(loansActive.reduce((s, l) => s + (l.amount - l.amountRepaid), 0))} outstanding
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-muted">Upcoming repayment</p>
            <TrendingUp className="h-4 w-4 text-warning-500" />
          </div>
          {next ? (
            <>
              <p className="mt-2 font-display text-xl font-bold text-ink">{formatNaira(next.amount)}</p>
              <p className="mt-1 text-xs text-warning-600 font-medium">
                Due in {next.dueInDays} day{next.dueInDays === 1 ? '' : 's'} · {next.loan.id}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-muted">No scheduled repayment</p>
          )}
        </Card>
      </div>

      {/* Balance trend + repayment CTA */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Balance trend" subtitle="This week (demo data)" />
          <div className="h-56 px-2 pb-4 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={balanceTrend}>
                <defs>
                  <linearGradient id="bal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F47A20" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#F47A20" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#8A8A8A' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#8A8A8A' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatNaira(v, { compact: true })}
                />
                <Tooltip {...CHART_TIP} formatter={(value) => [formatNaira(Number(value)), 'Balance']} />
                <Area type="monotone" dataKey="balance" stroke="#F47A20" strokeWidth={2.5} fill="url(#bal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {next && (
          <Card className="lg:col-span-2 p-5">
            <div className="flex h-full flex-col justify-between rounded-xl bg-warning-50 p-5">
              <div>
                <p className="text-xs font-semibold text-warning-700">Loan repayment due</p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">{formatNaira(next.amount)}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {next.loan.purpose} · due {formatDate(next.loan.nextDueDate)}
                </p>
              </div>
              <Button
                variant="secondary"
                className="mt-5 w-full"
                onClick={() => {
                  toast('info', 'Repayment simulated', 'In the live product this debits your wallet instantly. No funds moved.');
                }}
              >
                Repay now
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Recent transactions */}
      <Card>
        <CardHeader
          title="Recent transactions"
          subtitle="Your latest account activity"
          action={
            <button onClick={() => navigate('/app/transactions')} className="text-xs font-semibold text-brand-600 transition hover:opacity-80">
              View all
            </button>
          }
        />
        {!mounted ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-black/[0.05]" />
            ))}
          </div>
        ) : txns.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-muted">Your transactions will appear here.</div>
        ) : (
          <ul className="divide-y divide-black/[0.04] px-2 pb-2">
            {txns.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-3 py-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${t.type === 'credit' ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600'}`}>
                  {t.type === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{t.narration}</p>
                  <p className="text-[11px] text-ink-muted">{relativeTime(t.createdAt)} · {t.channel}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${t.type === 'credit' ? 'text-success-600' : 'text-danger-600'}`}>
                    {t.type === 'credit' ? '+' : '−'}
                    {formatNaira(t.amount)}
                  </p>
                  <Badge tone={statusTone[t.status]}>{t.status}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="px-5 pb-4">
          <SimulatedNote />
        </div>
      </Card>
    </div>
  );
}
