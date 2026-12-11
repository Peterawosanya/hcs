import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, FileText, UserPlus, Landmark, Inbox } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Table, Tabs, TableSpinner } from '@/components/ui';
import { approvals as seedApprovals } from '@/data/mock';
import type { ApprovalRequest } from '@/data/types';
import { formatNaira, relativeTime } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const kindIcon = {
  loan: Landmark,
  withdrawal: FileText,
  account: UserPlus,
} as const;

export default function Approvals() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('pending');
  const [items, setItems] = useState<ApprovalRequest[]>(seedApprovals);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 450);
    return () => window.clearTimeout(t);
  }, []);

  const pending = items.filter((a) => a.status === 'pending');
  const decided = items.filter((a) => a.status !== 'pending');
  const visible = tab === 'pending' ? pending : decided;

  const decide = (id: string, approve: boolean) => {
    setItems((list) => list.map((a) => (a.id === id ? { ...a, status: approve ? 'approved' : 'rejected' } : a)));
    toast(
      approve ? 'success' : 'error',
      approve ? 'Request approved' : 'Request rejected',
      'The requester has been notified and the audit trail updated (simulated).',
    );
  };

  const tabs = [
    { id: 'pending', label: 'Pending', count: pending.length },
    { id: 'history', label: 'History', count: decided.length },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <div className="p-4">
          <Tabs tabs={tabs} active={tab} onChange={setTab} />
        </div>

        {loading ? (
          <TableSpinner />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-5 w-5" />}
            title={tab === 'pending' ? 'Approval queue is clear' : 'No history yet'}
            body={
              tab === 'pending'
                ? 'Loan, withdrawal and account-opening requests will appear here for review.'
                : 'Approved and rejected requests will be archived here for audit.'
            }
          />
        ) : (
          <ul className="divide-y divide-black/[0.04] px-2 pb-2">
            {visible.map((a) => {
              const Icon = kindIcon[a.kind];
              return (
                <li key={a.id} className="flex flex-col gap-3 px-3 py-4 transition hover:bg-black/[0.02] md:flex-row md:items-center">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">{a.title}</p>
                      <Badge tone={a.status === 'pending' ? 'amber' : a.status === 'approved' ? 'green' : 'red'}>{a.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {a.requester} · {relativeTime(a.submittedAt)}
                      {a.amount > 0 && <> · {formatNaira(a.amount)}</>}
                    </p>
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">{a.detail}</p>
                  </div>
                  {a.status === 'pending' && (
                    <div className="flex shrink-0 gap-2">
                      <Button size="sm" variant="success" onClick={() => decide(a.id, true)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => decide(a.id, false)}>
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Approval policy" subtitle="How the demo routes requests" />
        <ul className="space-y-2 px-5 pb-5 pt-1 text-xs leading-relaxed text-ink-soft">
          <li>• Loans above ₦500,000 require two approvers before disbursement.</li>
          <li>• Early fixed-deposit withdrawals are prorated per policy section 4.2.</li>
          <li>• Account openings auto-provision at KYC Tier 1 until documents are verified.</li>
        </ul>
      </Card>
    </div>
  );
}
