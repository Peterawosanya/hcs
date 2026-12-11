import { useEffect, useMemo, useState } from 'react';
import { SearchX, Plus, CalendarClock } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  SelectInput,
  statusTone,
  Table,
  TableSpinner,
  Tabs,
  TextInput,
} from '@/components/ui';
import { loans } from '@/data/mock';
import type { Loan, LoanStatus } from '@/data/types';
import { formatDate, formatNaira } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const PAGE_SIZE = 8;

const totalOf = (rows: Loan[]) => rows.reduce((s, l) => s + l.amount, 0);

export default function Loans() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Loan | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({ customer: '', amount: '', purpose: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 550);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => setPage(1), [tab, query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loans.filter(
      (l) =>
        (tab === 'all' || l.status === tab) &&
        (!q || l.customerName.toLowerCase().includes(q) || l.id.toLowerCase().includes(q) || l.purpose.toLowerCase().includes(q)),
    );
  }, [tab, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const tabs = [
    { id: 'all', label: 'All', count: loans.length },
    { id: 'pending', label: 'Pending', count: loans.filter((l) => l.status === 'pending').length },
    { id: 'active', label: 'Active', count: loans.filter((l) => l.status === 'active').length },
    { id: 'overdue', label: 'Overdue', count: loans.filter((l) => l.status === 'overdue').length },
    { id: 'repaid', label: 'Repaid', count: loans.filter((l) => l.status === 'repaid').length },
    { id: 'rejected', label: 'Rejected', count: loans.filter((l) => l.status === 'rejected').length },
  ];

  const monthlyInstalment = (l: Loan) =>
    (l.amount * (1 + (l.interestRate / 100) * (l.tenureMonths / 12))) / l.tenureMonths;

  const submitApplication = () => {
    const errs: Record<string, string> = {};
    if (!form.customer.trim()) errs.customer = 'Enter the customer name';
    const amount = Number(form.amount.replace(/[^\d.]/g, ''));
    if (!amount || amount < 10_000) errs.amount = 'Minimum loan amount is ₦10,000';
    if (form.purpose.trim().length < 4) errs.purpose = 'Briefly describe the purpose';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setApplyOpen(false);
    toast('success', 'Application recorded', `${form.customer} — ${formatNaira(amount)} queued for credit review.`);
    setForm({ customer: '', amount: '', purpose: '' });
    setErrors({});
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Value of listed loans</p>
          <p className="mt-2 font-display text-xl font-bold text-ink">{formatNaira(totalOf(loans), { compact: true })}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Pending review</p>
          <p className="mt-2 font-display text-xl font-bold text-warning-600">
            {loans.filter((l) => l.status === 'pending').length} applications
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Overdue exposure</p>
          <p className="mt-2 font-display text-xl font-bold text-danger-600">
            {formatNaira(totalOf(loans.filter((l) => l.status === 'overdue')), { compact: true })}
          </p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
          <Tabs tabs={tabs} active={tab} onChange={setTab} />
          <div className="flex gap-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Search borrower or loan ID…" className="md:w-64" />
            <Button variant="secondary" onClick={() => setApplyOpen(true)}>
              <Plus className="h-4 w-4" /> New application
            </Button>
          </div>
        </div>

        {loading ? (
          <TableSpinner />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No loans in this view"
            body="Try another status tab or clear your search to see more results."
            action={
              <Button variant="ghost" size="sm" onClick={() => { setQuery(''); setTab('all'); }}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <Table head={['Loan', 'Borrower', 'Amount', 'Repayment progress', 'Status', 'Next due']}>
              {rows.map((l) => {
                const progress = Math.min(100, Math.round((l.amountRepaid / l.amount) * 100));
                return (
                  <tr key={l.id} onClick={() => setSelected(l)} className="cursor-pointer transition hover:bg-brand-50/40">
                    <td className="px-5 py-3">
                      <p className="font-mono text-xs font-semibold text-ink">{l.id}</p>
                      <p className="max-w-40 truncate text-xs text-ink-muted">{l.purpose}</p>
                    </td>
                    <td className="px-5 py-3 font-medium text-ink">{l.customerName}</td>
                    <td className="px-5 py-3 font-semibold text-ink">{formatNaira(l.amount)}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/[0.06]">
                          <div
                            className={`h-full rounded-full ${progress === 100 ? 'bg-success-500' : 'bg-brand-500'}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-ink-muted">{progress}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={statusTone[l.status]}>{l.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-ink-muted">{formatDate(l.nextDueDate)}</td>
                  </tr>
                );
              })}
            </Table>
            <Pagination page={page} pageCount={pageCount} onPage={setPage} />
          </>
        )}
      </Card>

      {/* Loan detail */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Loan detail" subtitle={selected?.id} maxWidth="max-w-lg">
        {selected && (
          <div className="space-y-5">
            <div className="rounded-xl bg-surface-alt p-4">
              <p className="font-display text-2xl font-bold text-ink">{formatNaira(selected.amount)}</p>
              <p className="mt-1 text-xs text-ink-muted">
                {selected.customerName} · {selected.tenureMonths} months at {selected.interestRate}% p.a.
              </p>
              <div className="mt-3 flex items-center gap-2 text-xs text-ink-soft">
                <CalendarClock className="h-3.5 w-3.5 text-brand-500" />
                Applied {formatDate(selected.appliedAt)} · Next due {formatDate(selected.nextDueDate)}
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                ['Purpose', selected.purpose],
                ['Status', <Badge tone={statusTone[selected.status]}>{selected.status}</Badge>],
                ['Repaid so far', formatNaira(selected.amountRepaid)],
                ['Outstanding', formatNaira(selected.amount - selected.amountRepaid)],
                ['Monthly instalment', formatNaira(Math.round(monthlyInstalment(selected)))],
                ['Total repayable', formatNaira(Math.round(monthlyInstalment(selected) * selected.tenureMonths))],
              ].map(([k, v], i) => (
                <div key={i}>
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="mt-0.5 font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {selected.status === 'pending' ? (
              <div className="flex gap-3">
                <Button
                  variant="danger"
                  className="flex-1"
                  onClick={() => {
                    setSelected(null);
                    toast('error', 'Loan declined', `${selected.id} declined — applicant notified by SMS and email.`);
                  }}
                >
                  Decline
                </Button>
                <Button
                  variant="success"
                  className="flex-1"
                  onClick={() => {
                    setSelected(null);
                    toast('success', 'Loan approved', `${selected.id} approved. Disbursement scheduled for next batch.`);
                  }}
                >
                  Approve & disburse
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setSelected(null);
                  toast('info', 'Repayment schedule sent', `Full schedule for ${selected.id} emailed to ${selected.customerName}.`);
                }}
              >
                Send repayment schedule
              </Button>
            )}
          </div>
        )}
      </Modal>

      {/* New application */}
      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="New loan application" subtitle="Queues an offline application for credit review">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submitApplication();
          }}
        >
          <TextInput label="Customer name" required value={form.customer} onChange={(v) => setForm({ ...form, customer: v })} placeholder="Start typing customer name" error={errors.customer} />
          <TextInput
            label="Amount requested (NGN)"
            required
            inputMode="numeric"
            value={form.amount}
            onChange={(v) => setForm({ ...form, amount: v })}
            placeholder="250,000"
            error={errors.amount}
            hint="Minimum ₦10,000 · Maximum ₦5,000,000"
          />
          <TextInput label="Purpose" required value={form.purpose} onChange={(v) => setForm({ ...form, purpose: v })} placeholder="e.g. Market goods restocking" error={errors.purpose} />
          <div className="rounded-lg bg-brand-50 p-3 text-[11px] leading-relaxed text-brand-700">
            Simulated workflow — interest pricing and scoring are pre-configured for the demo.
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setApplyOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Submit application</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
