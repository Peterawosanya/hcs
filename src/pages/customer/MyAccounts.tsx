import { Copy, CheckCircle2, Eye, EyeOff, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, CardHeader, SimulatedNote } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { demoCustomer, mySavings, myTransactions } from '@/data/customerDemo';
import { formatNaira, relativeTime } from '@/lib/format';

export default function MyAccounts() {
  const { simulatedBalance, toast } = useApp();
  const [show, setShow] = useState(true);
  const [copied, setCopied] = useState(false);
  const savings = mySavings();
  const txns = myTransactions().slice(0, 4);
  const savingsTotal = savings.reduce((s, p) => s + p.balance, 0);
  const mask = (v: string) => (show ? v : '••••••••');

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-ink-muted">Wallet account</p>
              <p className="mt-2 font-display text-2xl font-bold text-ink">{show ? formatNaira(simulatedBalance) : '₦ ••••••'}</p>
            </div>
            <button onClick={() => setShow((s) => !s)} className="rounded-lg bg-black/[0.04] p-2 text-ink-soft transition hover:bg-black/[0.08]" aria-label="Toggle balance visibility">
              {show ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-5 space-y-2 rounded-xl bg-surface-alt p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-xs text-ink-muted">Account number</span>
              <span className="flex items-center gap-2 font-mono text-sm font-semibold text-ink">
                {demoCustomer.accountId}
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(demoCustomer.accountId).catch(() => {});
                    setCopied(true);
                    toast('success', 'Account number copied');
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                  aria-label="Copy account number"
                  className="text-ink-muted transition hover:text-ink"
                >
                  {copied ? <CheckCircle2 className="h-4 w-4 text-success-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-xs text-ink-muted">Bank</span>
              <span className="font-medium text-ink">Heritage Credit Solution (058)</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-xs text-ink-muted">Account type</span>
              <span className="font-medium text-ink">Wallet · KYC Tier {demoCustomer.kycTier}</span>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Savings accounts</p>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{show ? formatNaira(savingsTotal) : '₦ ••••••'}</p>
          <div className="mt-5 space-y-3">
            {savings.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl bg-surface-alt px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{p.name}</p>
                  <p className="text-[11px] capitalize text-ink-muted">{p.frequency} auto-save</p>
                </div>
                <span className="text-sm font-semibold text-ink">{show ? formatNaira(p.balance) : '₦ ••••'}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Recent activity on this account" subtitle="Latest wallet movements" />
        <ul className="divide-y divide-black/[0.04] px-2 pb-3">
          {txns.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-3 py-3">
              <span className={`flex h-9 w-9 items-center justify-center rounded-full ${t.type === 'credit' ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600'}`}>
                {t.type === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{t.narration}</p>
                <p className="text-[11px] text-ink-muted">{relativeTime(t.createdAt)}</p>
              </div>
              <span className={`text-sm font-semibold ${t.type === 'credit' ? 'text-success-600' : 'text-danger-600'}`}>
                {t.type === 'credit' ? '+' : '−'}
                {formatNaira(t.amount)}
              </span>
            </li>
          ))}
        </ul>
        <div className="px-5 pb-4">
          <SimulatedNote />
        </div>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="text-sm font-semibold text-ink">Tier limits</p>
          <p className="mt-0.5 text-xs text-ink-muted">Upgrade your KYC tier to raise single-deposit and balance limits.</p>
        </div>
        <Badge tone={demoCustomer.kycTier === 3 ? 'green' : 'orange'}>Current: Tier {demoCustomer.kycTier}</Badge>
      </Card>
    </div>
  );
}
