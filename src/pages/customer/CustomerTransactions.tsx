import { useMemo, useState } from 'react';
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
  Tabs,
} from '@/components/ui';
import { myTransactions } from '@/data/customerDemo';
import type { Transaction } from '@/data/types';
import { formatDateTime, formatNaira } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const PAGE_SIZE = 10;

export default function CustomerTransactions() {
  const { toast } = useApp();
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);

  const txns = useMemo(() => myTransactions(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return txns.filter(
      (t) =>
        (tab === 'all' || t.type === tab) &&
        (!q || t.narration.toLowerCase().includes(q) || t.reference.toLowerCase().includes(q) || t.channel.includes(q)),
    );
  }, [txns, tab, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const inflow = txns.filter((t) => t.type === 'credit' && t.status === 'successful').reduce((s, t) => s + t.amount, 0);
  const outflow = txns.filter((t) => t.type === 'debit' && t.status === 'successful').reduce((s, t) => s + t.amount, 0);

  const tabs = [
    { id: 'all', label: 'All', count: txns.length },
    { id: 'credit', label: 'Money in', count: txns.filter((t) => t.type === 'credit').length },
    { id: 'debit', label: 'Money out', count: txns.filter((t) => t.type === 'debit').length },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Money in (last 30 days)</p>
          <p className="mt-2 font-display text-xl font-bold text-success-600">+{formatNaira(inflow)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Money out (last 30 days)</p>
          <p className="mt-2 font-display text-xl font-bold text-danger-600">−{formatNaira(outflow)}</p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <Tabs tabs={tabs} active={tab} onChange={setTab} />
          <div className="flex flex-1 flex-wrap justify-end gap-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Search narration or reference…" className="w-full sm:w-64" />
            <Button variant="ghost" onClick={() => toast('info', 'Export queued', 'Your statement will be emailed as a PDF (simulated).')}>
              <Download className="h-4 w-4" /> Statement
            </Button>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="Nothing here yet"
            body="No transaction matches your search. Try a different keyword or clear the filter."
            action={
              <Button variant="ghost" size="sm" onClick={() => { setQuery(''); setTab('all'); }}>
                Reset
              </Button>
            }
          />
        ) : (
          <>
            <Table head={['', 'Narration', 'Reference', 'Amount', 'Status', 'Date']}>
              {rows.map((t) => (
                <tr key={t.id} onClick={() => setSelected(t)} className="cursor-pointer transition hover:bg-brand-50/40">
                  <td className="px-5 py-3">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-full ${t.type === 'credit' ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600'}`}>
                      {t.type === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">{t.narration}</p>
                    <p className="text-[11px] capitalize text-ink-muted">{t.channel}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-ink-soft">{t.reference}</td>
                  <td className={`px-5 py-3 font-semibold ${t.type === 'credit' ? 'text-success-600' : 'text-danger-600'}`}>
                    {t.type === 'credit' ? '+' : '−'}
                    {formatNaira(t.amount)}
                  </td>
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

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Transaction detail" subtitle={selected?.reference}>
        {selected && (
          <div className="space-y-5">
            <div className={`rounded-xl p-6 text-center ${selected.type === 'credit' ? 'bg-success-50' : 'bg-danger-50'}`}>
              <p className={`font-display text-2xl font-bold ${selected.type === 'credit' ? 'text-success-700' : 'text-danger-700'}`}>
                {selected.type === 'credit' ? '+' : '−'}
                {formatNaira(selected.amount)}
              </p>
              <p className="mt-1 text-xs opacity-80">{selected.narration}</p>
            </div>
            <dl className="space-y-3 text-sm">
              {[
                ['Reference', selected.reference],
                ['Channel', selected.channel],
                ['Fee', selected.fee ? formatNaira(selected.fee) : '₦0'],
                ['Status', <Badge tone={statusTone[selected.status]}>{selected.status}</Badge>],
                ['Date', formatDateTime(selected.createdAt)],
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
                toast('info', 'Receipt sent', `Receipt for ${selected.reference} emailed to you (simulated).`);
              }}
            >
              Email me this receipt
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
