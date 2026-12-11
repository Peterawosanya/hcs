import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, SearchX, Download } from 'lucide-react';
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
} from '@/components/ui';
import { transactions } from '@/data/mock';
import type { Transaction } from '@/data/types';
import { formatDateTime, formatNaira } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const PAGE_SIZE = 10;

export default function Transactions() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [channel, setChannel] = useState('all');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 650);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => setPage(1), [tab, channel, status, query]);

  const channelOptions = [
    { value: 'all', label: 'All channels' },
    { value: 'transfer', label: 'Transfer' },
    { value: 'deposit', label: 'Deposit' },
    { value: 'withdrawal', label: 'Withdrawal' },
    { value: 'repayment', label: 'Repayment' },
    { value: 'bill', label: 'Bills & airtime' },
    { value: 'savings', label: 'Savings' },
  ];
  const statusOptions = [
    { value: 'all', label: 'All statuses' },
    { value: 'successful', label: 'Successful' },
    { value: 'pending', label: 'Pending' },
    { value: 'failed', label: 'Failed' },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter(
      (t) =>
        (tab === 'all' || t.type === tab) &&
        (channel === 'all' || t.channel === channel) &&
        (status === 'all' || t.status === status) &&
        (!q || t.customerName.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q) || t.narration.toLowerCase().includes(q)),
    );
  }, [tab, channel, status, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const tabs = [
    { id: 'all', label: 'All', count: transactions.length },
    { id: 'credit', label: 'Credits', count: transactions.filter((t) => t.type === 'credit').length },
    { id: 'debit', label: 'Debits', count: transactions.filter((t) => t.type === 'debit').length },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <Tabs tabs={tabs} active={tab} onChange={setTab} />
          <div className="flex flex-1 flex-wrap justify-end gap-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Search name, reference, narration…" className="w-full sm:w-64" />
            <SelectInput value={channel} onChange={setChannel} options={channelOptions} />
            <SelectInput value={status} onChange={setStatus} options={statusOptions} />
            <Button variant="ghost" onClick={() => toast('info', 'Export queued', 'Filtered transactions will be emailed as CSV.')}>
              <Download className="h-4 w-4" /> Export
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <TableSpinner rows={10} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No transactions match"
            body="Adjust the filters or search with a different reference or customer name."
            action={
              <Button variant="ghost" size="sm" onClick={() => { setQuery(''); setTab('all'); setChannel('all'); setStatus('all'); }}>
                Reset filters
              </Button>
            }
          />
        ) : (
          <>
            <Table head={['', 'Customer', 'Narration', 'Channel', 'Amount', 'Fee', 'Status', 'Date']}>
              {rows.map((t) => (
                <tr key={t.id} onClick={() => setSelected(t)} className="cursor-pointer transition hover:bg-brand-50/40">
                  <td className="px-5 py-3">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full ${t.type === 'credit' ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600'}`}>
                      {t.type === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-medium text-ink">{t.customerName}</td>
                  <td className="max-w-52 truncate px-5 py-3 text-ink-muted">{t.narration}</td>
                  <td className="px-5 py-3 capitalize text-ink-muted">{t.channel}</td>
                  <td className={`px-5 py-3 font-semibold ${t.type === 'credit' ? 'text-success-600' : 'text-danger-600'}`}>
                    {t.type === 'credit' ? '+' : '−'}
                    {formatNaira(t.amount)}
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{t.fee ? formatNaira(t.fee) : '—'}</td>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Transaction detail" subtitle={selected?.reference} maxWidth="max-w-md">
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-col items-center rounded-xl bg-surface-alt p-6 text-center">
              <span className={`flex h-12 w-12 items-center justify-center rounded-full ${selected.type === 'credit' ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600'}`}>
                {selected.type === 'credit' ? <ArrowDownLeft className="h-6 w-6" /> : <ArrowUpRight className="h-6 w-6" />}
              </span>
              <p className={`mt-3 font-display text-2xl font-bold ${selected.type === 'credit' ? 'text-success-600' : 'text-danger-600'}`}>
                {selected.type === 'credit' ? '+' : '−'}
                {formatNaira(selected.amount)}
              </p>
              {selected.fee > 0 && <p className="mt-1 text-xs text-ink-muted">Fee {formatNaira(selected.fee)}</p>}
            </div>
            <dl className="space-y-3 text-sm">
              {[
                ['Customer', selected.customerName],
                ['Narration', selected.narration],
                ['Channel', selected.channel],
                ['Reference', selected.reference],
                ['Status', <Badge tone={statusTone[selected.status]}>{selected.status}</Badge>],
                ['Date', formatDateTime(selected.createdAt)],
              ].map(([k, v], i) => (
                <div key={i} className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-xs text-ink-muted">{k}</dt>
                  <dd className="text-right font-medium capitalize text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setSelected(null);
                toast('info', 'Receipt sent', `Receipt for ${selected.reference} emailed to ${selected.customerName}.`);
              }}
            >
              Email receipt to customer
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
