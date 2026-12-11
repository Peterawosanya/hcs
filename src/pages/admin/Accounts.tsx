import { useMemo, useState, useEffect } from 'react';
import { Wallet, SearchX, Eye, EyeOff } from 'lucide-react';
import {
  Avatar,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Pagination,
  SearchInput,
  SelectInput,
  statusTone,
  Table,
  TableSpinner,
} from '@/components/ui';
import { customers } from '@/data/mock';
import { formatNaira } from '@/lib/format';

const PAGE_SIZE = 8;

export default function Accounts() {
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const [showBalances, setShowBalances] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => setPage(1), [query, type]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      const matchQ = !q || c.name.toLowerCase().includes(q) || c.accountId.includes(q);
      if (type === 'savings') return matchQ && c.savingsBalance > 0;
      if (type === 'wallet') return matchQ && c.balance > 0;
      return matchQ;
    });
  }, [query, type]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalMain = customers.reduce((s, c) => s + c.balance, 0);
  const totalSavings = customers.reduce((s, c) => s + c.savingsBalance, 0);
  const mask = (v: string) => (showBalances ? v : '₦ ••••••');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-ink-muted">Total ledger balance</p>
              <p className="mt-2 font-display text-xl font-bold text-ink">{mask(formatNaira(totalMain + totalSavings, { compact: true }))}</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Wallet balances</p>
          <p className="mt-2 font-display text-xl font-bold text-ink">{mask(formatNaira(totalMain, { compact: true }))}</p>
          <p className="mt-1 text-[11px] text-ink-muted">{customers.length} customer accounts</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Savings balances</p>
          <p className="mt-2 font-display text-xl font-bold text-ink">{mask(formatNaira(totalSavings, { compact: true }))}</p>
          <p className="mt-1 text-[11px] text-ink-muted">Across all plan types</p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Customer accounts"
          subtitle="Balances update in real time in the live product; figures shown are demo snapshots"
          action={
            <button
              onClick={() => setShowBalances((s) => !s)}
              className="flex items-center gap-1.5 rounded-md bg-black/[0.04] px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-black/[0.08]"
            >
              {showBalances ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {showBalances ? 'Hide' : 'Show'}
            </button>
          }
        />
        <div className="flex flex-col gap-3 p-4 md:flex-row">
          <SearchInput value={query} onChange={setQuery} placeholder="Search customer or account number…" className="flex-1" />
          <SelectInput
            value={type}
            onChange={setType}
            options={[
              { value: 'all', label: 'All accounts' },
              { value: 'wallet', label: 'With wallet balance' },
              { value: 'savings', label: 'With savings balance' },
            ]}
          />
        </div>

        {loading ? (
          <TableSpinner />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No accounts found"
            body="No account matches this search. Try a different name or number."
          />
        ) : (
          <>
            <Table head={['Customer', 'Account number', 'Wallet balance', 'Savings balance', 'KYC', 'Status']}>
              {rows.map((c) => (
                <tr key={c.id} className="transition hover:bg-brand-50/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} />
                      <div>
                        <p className="font-medium text-ink">{c.name}</p>
                        <p className="text-xs text-ink-muted">{c.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-ink-soft">{c.accountId}</td>
                  <td className="px-5 py-3 font-semibold text-ink">{mask(formatNaira(c.balance))}</td>
                  <td className="px-5 py-3 font-semibold text-ink">{mask(formatNaira(c.savingsBalance))}</td>
                  <td className="px-5 py-3">
                    <Badge tone={c.kycTier === 3 ? 'green' : c.kycTier === 2 ? 'blue' : 'grey'}>Tier {c.kycTier}</Badge>
                  </td>
                  <td className="px-5 py-3">
                    <Badge tone={statusTone[c.status]}>{c.status}</Badge>
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} pageCount={pageCount} onPage={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
