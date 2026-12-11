import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, SearchX, Plus, Download } from 'lucide-react';import {
  Avatar,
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
  StatCard,
  TextInput,
} from '@/components/ui';
import { transactions } from '@/data/mock';
import type { Transaction } from '@/data/types';
import { formatDateTime, formatNaira } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const PAGE_SIZE = 8;

export default function Deposits() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [postOpen, setPostOpen] = useState(false);
  const [form, setForm] = useState({ customer: '', amount: '', channel: 'branch' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(t);
  }, []);

  const deposits = useMemo(() => transactions.filter((t) => t.channel === 'deposit'), []);

  useEffect(() => setPage(1), [query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deposits.filter((t) => !q || t.customerName.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q));
  }, [deposits, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const todayTotal = deposits
    .filter((t) => t.status === 'successful')
    .reduce((s, t) => s + t.amount, 0);

  const postDeposit = () => {
    const errs: Record<string, string> = {};
    if (!form.customer.trim()) errs.customer = 'Enter the customer name';
    const amount = Number(form.amount.replace(/[^\d.]/g, ''));
    if (!amount || amount < 500) errs.amount = 'Minimum deposit is ₦500';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setPostOpen(false);
    toast('success', 'Deposit posted', `${formatNaira(amount)} credited to ${form.customer} — demo only.`);
    setForm({ customer: '', amount: '', channel: 'branch' });
    setErrors({});
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Deposits (demo ledger)" value={formatNaira(todayTotal, { compact: true })} delta="Last 30 days" icon={<ArrowDownLeft className="h-5 w-5" />} accent="success" />
        <StatCard label="Successful" value={deposits.filter((t) => t.status === 'successful').length.toLocaleString('en-NG')} delta="Counted transactions" icon={<ArrowDownLeft className="h-5 w-5" />} />
        <StatCard label="Pending" value={deposits.filter((t) => t.status === 'pending').length.toLocaleString('en-NG')} delta="Awaiting value confirmation" icon={<ArrowDownLeft className="h-5 w-5" />} accent="warning" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search depositor or reference…" className="flex-1" />
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => toast('info', 'Export queued', 'Deposit register will be emailed as CSV.')}>
              <Download className="h-4 w-4" /> Export
            </Button>
            <Button variant="secondary" onClick={() => setPostOpen(true)}>
              <Plus className="h-4 w-4" /> Post deposit
            </Button>
          </div>
        </div>

        {loading ? (
          <TableSpinner />
        ) : rows.length === 0 ? (
          <EmptyState icon={<SearchX className="h-5 w-5" />} title="No deposits found" body="Nothing matches this search. Try another depositor or reference." />
        ) : (
          <>
            <Table head={['Depositor', 'Reference', 'Amount', 'Status', 'Date']}>
              {rows.map((t) => (
                <tr key={t.id} onClick={() => setSelected(t)} className="cursor-pointer transition hover:bg-brand-50/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={t.customerName} />
                      <span className="font-medium text-ink">{t.customerName}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-ink-soft">{t.reference}</td>
                  <td className="px-5 py-3 font-semibold text-success-600">+{formatNaira(t.amount)}</td>
                  <td className="px-5 py-3">
                    <Badge tone={statusTone[t.status]}>{t.status}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-ink-muted">{formatDateTime(t.createdAt)}</td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} pageCount={pageCount} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Deposit detail" subtitle={selected?.reference}>
        {selected && (
          <div className="space-y-5">
            <div className="rounded-xl bg-success-50 p-6 text-center">
              <p className="font-display text-2xl font-bold text-success-700">+{formatNaira(selected.amount)}</p>
              <p className="mt-1 text-xs text-success-700/80">{selected.narration}</p>
            </div>
            <dl className="space-y-3 text-sm">
              {[
                ['Customer', selected.customerName],
                ['Reference', selected.reference],
                ['Status', <Badge tone={statusTone[selected.status]}>{selected.status}</Badge>],
                ['Date', formatDateTime(selected.createdAt)],
              ].map(([k, v], i) => (
                <div key={i} className="flex justify-between gap-4">
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="text-right font-medium capitalize text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <Button variant="ghost" className="w-full" onClick={() => { setSelected(null); toast('info', 'Receipt sent', `Deposit receipt emailed to ${selected.customerName}.`); }}>
              Email receipt
            </Button>
          </div>
        )}
      </Modal>

      <Modal open={postOpen} onClose={() => setPostOpen(false)} title="Post cash deposit" subtitle="Teller workflow — simulated">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            postDeposit();
          }}
        >
          <TextInput label="Customer name" required value={form.customer} onChange={(v) => setForm({ ...form, customer: v })} placeholder="Start typing customer name" error={errors.customer} />
          <TextInput label="Amount (NGN)" required inputMode="numeric" value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} placeholder="50,000" error={errors.amount} hint="Minimum ₦500" />
          <SelectInput
            label="Channel"
            value={form.channel}
            onChange={(v) => setForm({ ...form, channel: v })}
            options={[
              { value: 'branch', label: 'Branch counter' },
              { value: 'agent', label: 'Agent network' },
              { value: 'transfer', label: 'Inbound transfer' },
            ]}
          />
          <div className="rounded-lg bg-warning-50 p-3 text-[11px] leading-relaxed text-warning-700">
            Demonstration only — no ledger is updated and no funds move.
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setPostOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Post deposit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
