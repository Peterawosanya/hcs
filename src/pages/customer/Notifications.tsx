import { useState } from 'react';
import { Bell, CheckCheck, Landmark, PiggyBank, ArrowLeftRight, Info } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Tabs } from '@/components/ui';
import { myNotifications } from '@/data/customerDemo';
import { relativeTime } from '@/lib/format';

const kindIcon = {
  transaction: ArrowLeftRight,
  loan: Landmark,
  savings: PiggyBank,
  system: Info,
} as const;

export default function Notifications() {
  const [items, setItems] = useState(myNotifications());
  const [tab, setTab] = useState('all');

  const unread = items.filter((n) => !n.read).length;
  const visible = tab === 'unread' ? items.filter((n) => !n.read) : items;

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
          <Tabs
            tabs={[
              { id: 'all', label: 'All', count: items.length },
              { id: 'unread', label: 'Unread', count: unread },
            ]}
            active={tab}
            onChange={setTab}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setItems((list) => list.map((n) => ({ ...n, read: true })));
            }}
            disabled={unread === 0}
          >
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </Button>
        </div>

        {visible.length === 0 ? (
          <EmptyState icon={<Bell className="h-5 w-5" />} title="You are all caught up" body="New alerts about transfers, loans and savings will appear here." />
        ) : (
          <ul className="divide-y divide-black/[0.04] px-2 pb-2">
            {visible.map((n) => {
              const Icon = kindIcon[n.kind];
              return (
                <li
                  key={n.id}
                  className={`flex items-start gap-3 px-3 py-4 transition ${!n.read ? 'bg-brand-50/40' : ''} hover:bg-black/[0.02]`}
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${n.read ? 'bg-black/[0.04] text-ink-muted' : 'bg-brand-50 text-brand-600'}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">{n.title}</p>
                      {!n.read && <Badge tone="orange">New</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{n.body}</p>
                    <p className="mt-1 text-[11px] text-ink-muted">{relativeTime(n.createdAt)}</p>
                  </div>
                  {!n.read && (
                    <button
                      onClick={() => setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)))}
                      className="shrink-0 rounded-md p-1 text-xs font-semibold text-brand-600 transition hover:bg-brand-50"
                    >
                      Mark read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Alert preferences" subtitle="Choose how you want to be notified (demo)" />
        <div className="flex flex-wrap gap-2 px-5 pb-5">
          {['Push notifications', 'SMS alerts', 'Email summaries'].map((c) => (
            <span key={c} className="rounded-full bg-success-50 px-3 py-1.5 text-[11px] font-semibold text-success-700">
              {c} · on
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
