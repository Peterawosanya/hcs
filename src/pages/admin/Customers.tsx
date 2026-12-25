import { useEffect, useMemo, useState } from 'react';
import { SearchX, Download, UserPlus } from 'lucide-react';
import {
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
  TextInput,
} from '@/components/ui';
import { customers } from '@/data/mock';
import type { Customer } from '@/data/types';
import { formatDate, formatNaira } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const PAGE_SIZE = 8;
const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'dormant', label: 'Dormant' },
  { value: 'suspended', label: 'Suspended' },
];

export default function Customers() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: 'Demo User', email: 'demo@example.invalid', phone: '00000000123' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 600);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => setPage(1), [query, status]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter(
      (c) =>
        (status === 'all' || c.status === status) &&
        (!q || c.name.toLowerCase().includes(q) || c.accountId.includes(q) || c.email.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)),
    );
  }, [query, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const submitNew = () => {
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 3) errs.name = 'Enter the customer’s full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email address';
    if (form.phone.replace(/\D/g, '').length < 10) errs.phone = 'Enter a valid phone number';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setAddOpen(false);
    setForm({ name: 'Demo User', email: 'demo@example.invalid', phone: '00000000123' });
    setErrors({});
    toast('success', 'Customer onboarded', `${form.name} was added with a provisional Tier 1 account.`);
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search name, email, account number…"
            className="flex-1"
          />
          <div className="flex gap-3">
            <SelectInput value={status} onChange={setStatus} options={statusOptions} />
            <Button variant="ghost" onClick={() => toast('info', 'Export queued', 'Customer list will be emailed to you as CSV.')}>
              <Download className="h-4 w-4" /> Export
            </Button>
            <Button variant="secondary" onClick={() => setAddOpen(true)}>
              <UserPlus className="h-4 w-4" /> New customer
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <TableSpinner />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No customers found"
            body="No customer matches your search or filter. Try a different name or clear the filter."
            action={
              <Button variant="ghost" size="sm" onClick={() => { setQuery(''); setStatus('all'); }}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <Table head={['Customer', 'Account', 'KYC', 'Balance', 'Status', 'Joined']}>
              {rows.map((c) => (
                <tr key={c.id} onClick={() => setSelected(c)} className="cursor-pointer transition hover:bg-brand-50/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{c.name}</p>
                        <p className="truncate text-xs text-ink-muted">{c.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-ink-soft">{c.accountId}</td>
                  <td className="px-5 py-3">
                    <Badge tone={c.kycTier === 3 ? 'green' : c.kycTier === 2 ? 'blue' : 'grey'}>Tier {c.kycTier}</Badge>
                  </td>
                  <td className="px-5 py-3 font-semibold text-ink">{formatNaira(c.balance)}</td>
                  <td className="px-5 py-3">
                    <Badge tone={statusTone[c.status]}>{c.status}</Badge>
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{formatDate(c.joinedAt)}</td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} pageCount={pageCount} onPage={setPage} />
          </>
        )}
      </Card>

      {/* Detail drawer/modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Customer profile" subtitle={selected?.id} maxWidth="max-w-lg">
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-xl bg-surface-alt p-4">
              <Avatar name={selected.name} className="h-12 w-12 text-sm" />
              <div className="min-w-0">
                <p className="font-display font-bold text-ink">{selected.name}</p>
                <p className="text-xs text-ink-muted">{selected.email}</p>
                <p className="text-xs text-ink-muted">{selected.phone} · {selected.gender}</p>
              </div>
              <Badge tone={statusTone[selected.status]} className="ml-auto shrink-0">
                {selected.status}
              </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                ['Account number', selected.accountId],
                ['BVN', `****${selected.bvn.slice(-6)}`],
                ['Main balance', formatNaira(selected.balance)],
                ['Savings balance', formatNaira(selected.savingsBalance)],
                ['Address', `${selected.address}, ${selected.city}, ${selected.state}`],
                ['Joined', formatDate(selected.joinedAt)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="mt-0.5 font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex gap-3">
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => {
                  setSelected(null);
                  toast('info', 'Statement queued', 'A 90-day account statement will be emailed shortly.');
                }}
              >
                Send statement
              </Button>
              <Button
                variant={selected.status === 'suspended' ? 'success' : 'danger'}
                className="flex-1"
                onClick={() => {
                  setSelected(null);
                  toast(
                    selected.status === 'suspended' ? 'success' : 'error',
                    selected.status === 'suspended' ? 'Account reactivated' : 'Account suspended',
                    `${selected.name} — action recorded in the audit log.`,
                  );
                }}
              >
                {selected.status === 'suspended' ? 'Reactivate' : 'Suspend'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* New customer modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Onboard new customer" subtitle="Creates a Tier 1 account pending KYC upload">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submitNew();
          }}
        >
          <TextInput readOnly={__BOARD_DEMO__} label="Full name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Adebayo Ogunlesi" error={errors.name} />
          <TextInput readOnly={__BOARD_DEMO__} label="Email address" required type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="customer@mail.com" error={errors.email} />
          <TextInput readOnly={__BOARD_DEMO__} label="Phone number" required type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="0803 000 0000" error={errors.phone} />
          <div className="rounded-lg bg-warning-50 p-3 text-[11px] leading-relaxed text-warning-700">
            Demonstration only — no real account is created and no personal data is stored.
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Create account</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
