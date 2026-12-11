import { useState } from 'react';
import { Landmark, Plus, CheckCircle2, Info, CalendarClock } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Modal, SelectInput, SimulatedNote, statusTone, TextInput } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { demoCustomer, myLoans, upcomingRepayment } from '@/data/customerDemo';
import { formatDate, formatNaira } from '@/lib/format';

export default function MyLoans() {
  const { toast } = useApp();
  const loans = myLoans();
  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({ amount: '', tenure: '6', purpose: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const next = upcomingRepayment();

  const monthly = (amount: number, rate: number, months: number) =>
    Math.round((amount * (1 + (rate / 100) * (months / 12))) / months);

  const amountNum = Number(form.amount.replace(/[^\d.]/g, '')) || 0;
  const tenureNum = Number(form.tenure);
  const eligibleLimit = 2_000_000;
  const estMonthly = monthly(amountNum, 5, tenureNum);

  const apply = () => {
    const errs: Record<string, string> = {};
    if (!amountNum || amountNum < 10_000) errs.amount = 'Minimum loan amount is ₦10,000';
    if (amountNum > eligibleLimit) errs.amount = 'Above your pre-approved limit of ₦2,000,000';
    if (form.purpose.trim().length < 4) errs.purpose = 'Briefly describe what the loan is for';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setApplyOpen(false);
    toast(
      'success',
      'Application submitted (simulated)',
      `${formatNaira(amountNum)} over ${tenureNum} months — you will get a decision within 24 hours.`,
    );
    setForm({ amount: '', tenure: '6', purpose: '' });
    setErrors({});
  };

  return (
    <div className="space-y-5">
      {next && (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-warning-50 text-warning-600">
              <CalendarClock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-ink-muted">Upcoming repayment</p>
              <p className="font-display text-lg font-bold text-ink">
                {formatNaira(next.amount)} · due in {next.dueInDays} day{next.dueInDays === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            onClick={() => toast('info', 'Repayment simulated', 'In the live product this debits your wallet instantly. No funds moved.')}
          >
            Repay now
          </Button>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-ink">My loans</h2>
          <p className="text-xs text-ink-muted">Pre-approved limit: {formatNaira(eligibleLimit)} at 5% per month</p>
        </div>
        <Button variant="secondary" onClick={() => setApplyOpen(true)}>
          <Plus className="h-4 w-4" /> Apply for a loan
        </Button>
      </div>

      {loans.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Landmark className="h-5 w-5" />}
            title="No loans yet"
            body="You have no loan history with Heritage Credit Solution. Apply now — decisions take less than a day in the live product."
            action={
              <Button variant="secondary" onClick={() => setApplyOpen(true)}>
                Apply for a loan
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {loans.map((l) => {
            const outstanding = l.amount - l.amountRepaid;
            const pct = Math.min(100, Math.round((l.amountRepaid / l.amount) * 100));
            return (
              <Card key={l.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-ink-muted">{l.id}</p>
                    <p className="font-display text-xl font-bold text-ink">{formatNaira(l.amount)}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{l.purpose}</p>
                  </div>
                  <Badge tone={statusTone[l.status]}>{l.status}</Badge>
                </div>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">Repaid {formatNaira(l.amountRepaid)}</span>
                    <span className="font-medium text-ink">{outstanding > 0 ? `${formatNaira(outstanding)} left` : 'Settled'}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.06]">
                    <div className={`h-full rounded-full ${pct === 100 ? 'bg-success-500' : 'bg-brand-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11px] text-ink-muted">
                    {l.tenureMonths} months · {l.interestRate}% per month · next due {formatDate(l.nextDueDate)}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="flex items-start gap-3 p-5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-500" />
        <p className="text-xs leading-relaxed text-ink-muted">
          Loan decisions, credit scoring and disbursement are fully simulated for this prototype — no credit check is performed
          and no money is lent.
        </p>
      </Card>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Apply for a loan" subtitle={`Pre-approved up to ${formatNaira(eligibleLimit)}`}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <TextInput label="Amount (NGN)" required inputMode="numeric" value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} placeholder="250,000" error={errors.amount} hint={`5% per month · ${tenureNum} months`} />
          <SelectInput
            label="Tenure"
            value={form.tenure}
            onChange={(v) => setForm({ ...form, tenure: v })}
            options={[
              { value: '3', label: '3 months' },
              { value: '6', label: '6 months' },
              { value: '9', label: '9 months' },
              { value: '12', label: '12 months' },
            ]}
          />
          <TextInput label="Purpose" required value={form.purpose} onChange={(v) => setForm({ ...form, purpose: v })} placeholder="e.g. Shop expansion" error={errors.purpose} />
          {amountNum >= 10_000 && amountNum <= eligibleLimit && (
            <div className="flex items-center gap-3 rounded-lg bg-success-50 p-3.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success-600" />
              <p className="text-xs leading-relaxed text-success-700">
                Estimated repayment: about <strong>{formatNaira(estMonthly)}</strong> per month.
              </p>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setApplyOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Submit application</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
