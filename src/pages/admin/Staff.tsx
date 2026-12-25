import { useEffect, useMemo, useState } from 'react';
import { SearchX, UserPlus, ShieldCheck, Lock } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  SearchInput,
  SelectInput,
  statusTone,
  Table,
  TableSpinner,
  StatCard,
  TextInput,
} from '@/components/ui';
import { staff as seedStaff } from '@/data/mock';
import type { Staff, StaffRole } from '@/data/types';
import { formatDate } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const roleOptions: Array<{ value: StaffRole | 'all'; label: string }> = [
  { value: 'all', label: 'All roles' },
  { value: 'Admin', label: 'Admin' },
  { value: 'Branch Manager', label: 'Branch Manager' },
  { value: 'Loan Officer', label: 'Loan Officer' },
  { value: 'Teller', label: 'Teller' },
  { value: 'Compliance', label: 'Compliance' },
];

export default function Staff() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<string>('all');
  const [selected, setSelected] = useState<Staff | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState({ name: 'Demo User', email: 'demo@example.invalid', role: 'Loan Officer' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(t);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return seedStaff.filter(
      (s) => (role === 'all' || s.role === role) && (!q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || s.branch.toLowerCase().includes(q)),
    );
  }, [query, role]);

  const invite = () => {
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 3) errs.name = 'Enter the staff full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid work email';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setInviteOpen(false);
    toast('success', 'Invitation sent', `${form.name} will receive an invite as ${form.role} (simulated).`);
    setForm({ name: 'Demo User', email: 'demo@example.invalid', role: 'Loan Officer' });
    setErrors({});
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Active staff" value={seedStaff.filter((s) => s.status === 'active').length.toLocaleString('en-NG')} delta="Across 5 locations" icon={<ShieldCheck className="h-5 w-5" />} />
        <StatCard label="Loan officers" value={seedStaff.filter((s) => s.role === 'Loan Officer').length.toLocaleString('en-NG')} delta="Frontline lending team" icon={<ShieldCheck className="h-5 w-5" />} accent="info" />
        <StatCard label="Suspended" value={seedStaff.filter((s) => s.status === 'suspended').length.toLocaleString('en-NG')} delta="Access revoked" icon={<Lock className="h-5 w-5" />} accent="warning" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search staff, email or branch…" className="flex-1" />
          <div className="flex gap-3">
            <SelectInput value={role} onChange={setRole} options={roleOptions} />
            <Button variant="secondary" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" /> Invite staff
            </Button>
          </div>
        </div>

        {loading ? (
          <TableSpinner />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No staff found"
            body="No team member matches this search or role filter."
            action={
              <Button variant="ghost" size="sm" onClick={() => { setQuery(''); setRole('all'); }}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <Table head={['Staff', 'Role', 'Branch', 'Status', 'Joined']}>
            {filtered.map((s) => (
              <tr key={s.id} onClick={() => setSelected(s)} className="cursor-pointer transition hover:bg-brand-50/40">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.name} />
                    <div>
                      <p className="font-medium text-ink">{s.name}</p>
                      <p className="text-xs text-ink-muted">{s.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <Badge tone={s.role === 'Admin' ? 'orange' : s.role === 'Compliance' ? 'blue' : 'grey'}>{s.role}</Badge>
                </td>
                <td className="px-5 py-3 text-ink-muted">{s.branch}</td>
                <td className="px-5 py-3">
                  <Badge tone={statusTone[s.status]}>{s.status}</Badge>
                </td>
                <td className="px-5 py-3 text-ink-muted">{formatDate(s.joinedAt)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Staff profile" subtitle={selected?.id}>
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-xl bg-surface-alt p-4">
              <Avatar name={selected.name} className="h-12 w-12 text-sm" />
              <div>
                <p className="font-display font-bold text-ink">{selected.name}</p>
                <p className="text-xs text-ink-muted">{selected.email}</p>
              </div>
              <Badge tone={statusTone[selected.status]} className="ml-auto">
                {selected.status}
              </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                ['Role', selected.role],
                ['Branch', selected.branch],
                ['Joined', formatDate(selected.joinedAt)],
                ['Last sign-in', 'Today, 08:12 AM'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-ink-muted">{k}</dt>
                  <dd className="mt-0.5 font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <Button
              variant={selected.status === 'suspended' ? 'success' : 'danger'}
              className="w-full"
              onClick={() => {
                setSelected(null);
                toast(
                  selected.status === 'suspended' ? 'success' : 'error',
                  selected.status === 'suspended' ? 'Access restored' : 'Access revoked',
                  `${selected.name} — portal access ${selected.status === 'suspended' ? 'restored' : 'revoked'} (simulated).`,
                );
              }}
            >
              {selected.status === 'suspended' ? 'Restore portal access' : 'Revoke portal access'}
            </Button>
          </div>
        )}
      </Modal>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite staff member" subtitle="Sends a portal invitation by email (simulated)">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            invite();
          }}
        >
          <TextInput readOnly={__BOARD_DEMO__} label="Full name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Kemi Shonibare" error={errors.name} />
          <TextInput readOnly={__BOARD_DEMO__} label="Work email" required type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="name@heritagecs.ng" error={errors.email} />
          <SelectInput
            label="Role"
            value={form.role}
            onChange={(v) => setForm({ ...form, role: v })}
            options={roleOptions.filter((r) => r.value !== 'all').map((r) => ({ value: r.value, label: r.label }))}
          />
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Send invite</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
