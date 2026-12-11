import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, SearchX, CheckCircle2, XCircle } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Modal,
  Pagination,
  SearchInput,
  statusTone,
  Table,
  TableSpinner,
  StatCard,
} from '@/components/ui';
import { transactions, withdrawalRequests } from '@/data/mock';
import type { Transaction } from '@/data/types';
import { formatDateTime, formatNaira, relativeTime } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const PAGE_SIZE = 8;

export default function Withdrawals() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [requests, setRequests] = useState(withdrawalRequests);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 550);
    return () => window.clearTimeout(t);
  }, []);

  const withdrawals = useMemo(() => transactions.filter((t) => t.channel === 'withdrawal'), []);

  useEffect(() => setPage(1), [query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return withdrawals.filter((t) => !q || t.customerName.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q));
  }, [withdrawals, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const decide = (id: string, approve: boolean) => {
    setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, status: approve ? 'approved' : 'rejected' } : r)));
    toast(
      approve ? 'success' : 'error',
      approve ? 'Withdrawal approved' : 'Withdrawal declined',
      'Decision recorded — customer notified (simulated).',
    );
  };

  const pending = requests.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Withdrawals (demo ledger)" value={formatNaira(withdrawals.reduce((s, t) => s + t.amount, 0), { compact: true })} delta="Last 30 days" icon={<ArrowUpRight className="h-5 w-5" />} accent="warning" />
        <StatCard label="Pending requests" value={pending.length.toLocaleString('en-NG')} delta="Awaiting dual approval" icon={<ArrowUpRight className="h-5 w-5" />} />
        <StatCard label="Total value of pending" value={formatNaira(pending.reduce((s, r) => s + r.amount, 0), { compact: true })} delta="Across all branches" icon={<ArrowUpRight className="h-5 w-5" />} accent="info" />
      </div>

      <Card>
        <CardHeader title="Withdrawal requests" subtitle="Early termination and large-sum requests" />
        {pending.length === 0 ? (
          <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="Queue is clear" body="There are no pending withdrawal requests. New requests will appear here." />
        ) : (
          <Table head={['Customer', 'Account', 'Amount', 'Requested', 'Decision']}>
            {pending.map((r) => (
              <tr key={r.id} className="transition hover:bg-brand-50/40">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.customerName} />
                    <span className="font-medium text-ink">{r.customerName}</span>
                  </div>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-ink-soft">{r.accountNumber}</td>
                <td className="px-5 py-3 font-semibold text-ink">{formatNaira(r.amount)}</td>
                <td className="px-5 py-3 text-xs text-ink-muted">{relativeTime(r.requestedAt)}</td>
                <td className="px-5 py-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant="success" onClick={() => decide(r.id, true)}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => decide(r.id, false)}>
                      <XCircle className="h-3.5 w-3.5" /> Decline
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader title="Withdrawal ledger" subtitle="Processed withdrawals across all channels" />
        <div className="p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search customer or reference…" />
        </div>
        {loading ? (
          <TableSpinner />
        ) : rows.length === 0 ? (
          <EmptyState icon={<SearchX className="h-5 w-5" />} title="No withdrawals found" body="Nothing matches this search. Try another customer or reference." />
        ) : (
          <>
            <Table head={['Customer', 'Narration', 'Amount', 'Status', 'Date']}>
              {rows.map((t) => (
                <tr key={t.id} onClick={() => setSelected(t)} className="cursor-pointer transition hover:bg-brand-50/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={t.customerName} />
                      <span className="font-medium text-ink">{t.customerName}</span>
                    </div>
                  </td>
                  <td className="max-w-52 truncate px-5 py-3 text-ink-muted">{t.narration}</td>
                  <td className="px-5 py-3 font-semibold text-danger-600">−{formatNaira(t.amount)}</td>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Withdrawal detail" subtitle={selected?.reference}>
        {selected && (
          <div className="space-y-5">
            <div className="rounded-xl bg-warning-50 p-6 text-center">
              <p className="font-display text-2xl font-bold text-warning-700">−{formatNaira(selected.amount)}</p>
              <p className="mt-1 text-xs text-warning-700/80">{selected.narration}</p>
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
          </div>
        )}
      </Modal>
    </div>
  );
}
