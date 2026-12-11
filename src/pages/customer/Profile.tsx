import { useState } from 'react';
import { UserRound, Mail, Phone, MapPin, IdCard, ShieldCheck, LogOut, CheckCircle2 } from 'lucide-react';
import { Avatar, Badge, Button, Card, CardHeader, Modal, TextInput } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { demoCustomer } from '@/data/customerDemo';
import { formatDate, formatNaira } from '@/lib/format';

export default function Profile() {
  const { toast } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ phone: demoCustomer.phone, city: demoCustomer.city, address: demoCustomer.address });
  const [error, setError] = useState('');
  const [limitsOpen, setLimitsOpen] = useState(false);

  const save = () => {
    if (form.phone.replace(/\D/g, '').length < 10) {
      setError('Enter a valid phone number');
      return;
    }
    setError('');
    setEditOpen(false);
    toast('success', 'Profile updated (simulated)', 'Your contact details were saved to the demo record.');
  };

  const limits = [
    ['Single deposit limit', demoCustomer.kycTier === 3 ? '₦5,000,000' : demoCustomer.kycTier === 2 ? '₦1,000,000' : '₦200,000'],
    ['Daily transfer limit', demoCustomer.kycTier === 3 ? '₦10,000,000' : demoCustomer.kycTier === 2 ? '₦2,000,000' : '₦300,000'],
    ['Maximum wallet balance', demoCustomer.kycTier === 3 ? 'Unlimited' : demoCustomer.kycTier === 2 ? '₦10,000,000' : '₦1,000,000'],
  ];

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div className="h-24 bg-ink" />
        <div className="-mt-10 px-6 pb-6">
          <Avatar name={demoCustomer.name} className="h-20 w-20 border-4 border-white text-lg shadow-card" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">{demoCustomer.name}</h2>
              <p className="text-xs text-ink-muted">Customer since {formatDate(demoCustomer.joinedAt)}</p>
            </div>
            <Badge tone={demoCustomer.kycTier === 3 ? 'green' : 'orange'} className="mt-1">
              KYC Tier {demoCustomer.kycTier}
            </Badge>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Personal details"
            subtitle="Kept on file for compliance"
            action={
              <Button size="sm" variant="ghost" onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            }
          />
          <ul className="space-y-4 px-5 pb-5 pt-2">
            {[
              { icon: Mail, label: 'Email', value: demoCustomer.email },
              { icon: Phone, label: 'Phone', value: demoCustomer.phone },
              { icon: MapPin, label: 'Address', value: `${demoCustomer.address}, ${demoCustomer.city}, ${demoCustomer.state}` },
              { icon: IdCard, label: 'BVN', value: `****${demoCustomer.bvn.slice(-6)}` },
            ].map((row) => (
              <li key={row.label} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <row.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">{row.label}</p>
                  <p className="truncate text-sm font-medium text-ink">{row.value}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Account limits"
              subtitle="Determined by your KYC tier"
              action={
                <Button size="sm" variant="ghost" onClick={() => setLimitsOpen(true)}>
                  View all
                </Button>
              }
            />
            <ul className="space-y-3 px-5 pb-5 pt-2">
              {limits.slice(0, 2).map(([k, v]) => (
                <li key={k} className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">{k}</span>
                  <span className="font-semibold text-ink">{v}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex items-start gap-3 p-5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success-500" />
            <div>
              <p className="text-sm font-semibold text-ink">Security is on</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                Two-factor authentication, device binding and instant card freeze are enabled in the live product.
              </p>
            </div>
          </Card>

          <Card className="p-5">
            <Button
              variant="ghost"
              className="w-full text-danger-600 hover:bg-danger-50"
              onClick={() => toast('info', 'Signed out (simulated)', 'In the live product this ends your session on all devices.')}
            >
              <LogOut className="h-4 w-4" /> Sign out of all devices
            </Button>
          </Card>
        </div>
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit profile" subtitle="Changes apply to your demo record">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <TextInput label="Phone number" required value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={error} />
          <TextInput label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
          <TextInput label="Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
          <div className="flex justify-end gap-3 pt-1">
            <Button variant="ghost" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">
              <CheckCircle2 className="h-4 w-4" /> Save changes
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={limitsOpen} onClose={() => setLimitsOpen(false)} title="All account limits" subtitle={`KYC Tier ${demoCustomer.kycTier}`}>
        <ul className="space-y-3">
          {limits.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between rounded-xl bg-surface-alt px-4 py-3 text-sm">
              <span className="text-ink-muted">{k}</span>
              <span className="font-semibold text-ink">{v}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">
          Tier 3 accounts enjoy the highest limits. Visit any branch with a valid ID and utility bill to upgrade.
        </p>
      </Modal>
    </div>
  );
}
