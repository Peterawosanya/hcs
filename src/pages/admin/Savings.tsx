import { useEffect, useMemo, useState } from 'react';
import { PiggyBank, SearchX, Plus, Target } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  statusTone,
  Table,
  TableSpinner,
  StatCard,
  TextInput,
} from '@/components/ui';
import { savingsPlans } from '@/data/mock';
import type { SavingsPlan } from '@/data/types';
import { formatDate, formatNaira } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const PAGE_SIZE = 8;

export default function Savings() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SavingsPlan | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ customer: '', name: '', target: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => setPage(1), [query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savingsPlans.filter((p) => !q || p.customerName.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
  }, [query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalSaved = savingsPlans.reduce((s, p) => s + p.balance, 0);
  const activePlans = savingsPlans.filter((p) => p.status === 'active').length;

  const createPlan = () => {
    const errs: Record<string, string> = {};
    if (!form.customer.trim()) errs.customer = 'Enter the customer name';
    if (form.name.trim().length < 3) errs.name = 'Give the plan a name';
    const target = Number(form.target.replace(/[^\d.]/g, ''));
    if (!target || target < 5_000) errs.target = 'Minimum target is ₦5,000';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setCreateOpen(false);
    toast('success', 'Savings plan created', `${form.name} for ${form.customer} — target ${formatNaira(target)}.`);
    setForm({ customer: '', name: '', target: '' });
    setErrors({});
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total savings under management" value={formatNaira(totalSaved, { compact: true })} delta="Across all plan types" icon={<PiggyBank className="h-5 w-5" />} accent="success" />
        <StatCard label="Active plans" value={activePlans.toLocaleString('en-NG')} delta="Auto-debit enabled" icon={<Target className="h-5 w-5" />} />
        <StatCard label="Avg. completion" value="62%" delta="Of stated targets" icon={<Target className="h-5 w-5" />} accent="info" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search customer or plan name…" className="flex-1" />
          <Button variant="secondary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New plan
          </Button>
        </div>

        {loading ? (
          <TableSpinner />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No savings plans found"
            body="No plan matches this search. Try a different customer or plan name."
            action={
              <Button variant="ghost" size="sm" onClick={() => setQuery('')}>
                Clear search
              </Button>
            }
          />
        ) : (
          <>
            <Table head={['Plan', 'Customer', 'Balance vs target', 'Frequency', 'Status', 'Maturity']}>
              {rows.map((p) => {
                const pct = Math.round((p.balance / p.target) * 100);
                return (
                  <tr key={p.id} onClick={() => setSelected(p)} className="cursor-pointer transition hover:bg-brand-50/40">
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{p.name}</p>
                      <p className="font-mono text-[11px] text-ink-muted">{p.id}</p>
                    </td>
                    <td className="px-5 py-3 text-ink">{p.customerName}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/[0.06]">
                          <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, pct)}%` }} />
                        </div>
                        <span className="text-xs text-ink-muted">{pct}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 capitalize text-ink-muted">{p.frequency}</td>
                    <td className="px-5 py-3">
                      <Badge tone={statusTone[p.status]}>{p.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-ink-muted">{formatDate(p.maturityDate)}</td>
                  </tr>
                );
              })}
            </Table>
            <Pagination page={page} pageCount={pageCount} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Savings plan" subtitle={selected?.id}>
        {selected && (
          <div className="space-y-5">
            <div className="rounded-xl bg-brand-50 p-6 text-center">
              <p className="font-display text-2xl font-bold text-brand-700">{formatNaira(selected.balance)}</p>
              <p className="mt-1 text-xs text-brand-700/80">of {formatNaira(selected.target)} target</p>
              <div className="mx-auto mt-3 h-2 w-40 overflow-hidden rounded-full bg-white/70">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, (selected.balance / selected.target) * 100)}%` }} />
              </div>
            </div>
            <dl className="space-y-3 text-sm">
              {[
                ['Customer', selected.customerName],
                ['Plan name', selected.name],
                ['Auto-save frequency', selected.frequency],
                ['Status', <Badge tone={statusTone[selected.status]}>{selected.status}</Badge>],
                ['Maturity date', formatDate(selected.maturityDate)],
              ].map(([k, v], i) => (
                <div key={i} className="flex justify-between gap-4">
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="text-right font-medium capitalize text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setSelected(null);
                toast('info', 'Plan statement sent', `${selected.name} statement emailed to ${selected.customerName}.`);
              }}
            >
              Email plan statement
            </Button>
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create savings plan" subtitle="Opens a target plan with auto-debit (simulated)">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            createPlan();
          }}
        >
          <TextInput label="Customer name" required value={form.customer} onChange={(v) => setForm({ ...form, customer: v })} placeholder="Start typing customer name" error={errors.customer} />
          <TextInput label="Plan name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Rent Fund" error={errors.name} />
          <TextInput label="Target amount (NGN)" required inputMode="numeric" value={form.target} onChange={(v) => setForm({ ...form, target: v })} placeholder="250,000" error={errors.target} hint="Minimum ₦5,000" />
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Create plan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
