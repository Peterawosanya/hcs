import { useState } from 'react';
import { PiggyBank, Plus, Target, CheckCircle2, Info } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Modal, SelectInput, SimulatedNote, statusTone, TextInput } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { demoCustomer, mySavings } from '@/data/customerDemo';
import { formatDate, formatNaira } from '@/lib/format';
import type { SavingsPlan } from '@/data/types';

export default function Savings() {
  const { toast } = useApp();
  const plans = mySavings();
  const [createOpen, setCreateOpen] = useState(false);
  const [topUp, setTopUp] = useState<SavingsPlan | null>(null);
  const [form, setForm] = useState({ name: '', target: '', frequency: 'weekly' });
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const totalSaved = plans.reduce((s, p) => s + p.balance, 0);

  const createPlan = () => {
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 3) errs.name = 'Give your plan a name';
    const target = Number(form.target.replace(/[^\d.]/g, ''));
    if (!target || target < 5_000) errs.target = 'Minimum target is ₦5,000';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setCreateOpen(false);
    toast('success', 'Savings plan created (simulated)', `${form.name} · target ${formatNaira(target)} · ${form.frequency} auto-save.`);
    setForm({ name: '', target: '', frequency: 'weekly' });
    setErrors({});
  };

  const fundPlan = () => {
    const value = Number(amount.replace(/[^\d.]/g, ''));
    if (!value || value < 500) {
      setErrors({ amount: 'Minimum top-up is ₦500' });
      return;
    }
    setTopUp(null);
    setAmount('');
    setErrors({});
    toast('success', 'Top-up successful (simulated)', `${formatNaira(value)} added to ${topUp?.name}.`);
  };

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-card md:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-white/60">Total savings</p>
            <p className="mt-2 font-display text-3xl font-bold">{formatNaira(totalSaved)}</p>
            <p className="mt-1 text-xs text-white/50">{plans.length} plan{plans.length === 1 ? '' : 's'} · up to 10% p.a. interest</p>
          </div>
          <Button variant="secondary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Start a plan
          </Button>
        </div>
      </div>

      {plans.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PiggyBank className="h-5 w-5" />}
            title="No savings plans yet"
            body="Start a target plan and automate deposits daily, weekly or monthly. Your progress will show here."
            action={
              <Button variant="secondary" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> Start a plan
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {plans.map((p) => {
            const pct = Math.min(100, Math.round((p.balance / p.target) * 100));
            return (
              <Card key={p.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Target className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">{p.name}</p>
                      <p className="text-[11px] capitalize text-ink-muted">{p.frequency} auto-save · matures {formatDate(p.maturityDate)}</p>
                    </div>
                  </div>
                  <Badge tone={statusTone[p.status]}>{p.status}</Badge>
                </div>
                <div className="mt-4">
                  <div className="flex items-end justify-between">
                    <p className="font-display text-xl font-bold text-ink">{formatNaira(p.balance)}</p>
                    <p className="text-xs text-ink-muted">of {formatNaira(p.target)}</p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.06]">
                    <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11px] font-medium text-brand-600">{pct}% of target</p>
                </div>
                <Button variant="ghost" size="sm" className="mt-4 w-full" onClick={() => setTopUp(p)}>
                  <Plus className="h-3.5 w-3.5" /> Top up this plan
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="flex items-start gap-3 p-5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-500" />
        <div>
          <p className="text-sm font-semibold text-ink">Auto-save never overdrafts you</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            Scheduled deductions are skipped when your wallet balance is too low, and you can pause a plan at any time.
          </p>
          <SimulatedNote className="mt-2" />
        </div>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Start a savings plan" subtitle="Automated deposits towards a goal (simulated)">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            createPlan();
          }}
        >
          <TextInput label="Plan name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Rent Fund" error={errors.name} />
          <TextInput label="Target amount (NGN)" required inputMode="numeric" value={form.target} onChange={(v) => setForm({ ...form, target: v })} placeholder="250,000" error={errors.target} hint="Minimum ₦5,000" />
          <SelectInput
            label="Auto-save frequency"
            value={form.frequency}
            onChange={(v) => setForm({ ...form, frequency: v })}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
          />
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Create plan</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!topUp} onClose={() => { setTopUp(null); setErrors({}); }} title={`Top up ${topUp?.name ?? ''}`} subtitle="Moves money from your wallet (simulated)">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            fundPlan();
          }}
        >
          <TextInput label="Amount (NGN)" required inputMode="numeric" value={amount} onChange={setAmount} placeholder="10,000" error={errors.amount} />
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => { setTopUp(null); setErrors({}); }}>Cancel</Button>
            <Button type="submit" variant="secondary">
              <CheckCircle2 className="h-4 w-4" /> Top up
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
