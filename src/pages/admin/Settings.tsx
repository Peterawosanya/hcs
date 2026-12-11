import { useState } from 'react';
import { Bell, Lock, Building2, ToggleLeft, ToggleRight } from 'lucide-react';
import { Button, Card, CardHeader, SelectInput, TextInput } from '@/components/ui';
import { useApp } from '@/context/AppContext';

function ToggleRow({
  title,
  body,
  defaultOn = false,
  onChange,
}: {
  title: string;
  body: string;
  defaultOn?: boolean;
  onChange?: (on: boolean) => void;
}) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-start justify-between gap-6 px-5 py-4">
      <div>
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{body}</p>
      </div>
      <button
        onClick={() => {
          setOn(!on);
          onChange?.(!on);
        }}
        aria-pressed={on}
        className={on ? 'text-brand-500' : 'text-ink-faint'}
      >
        {on ? <ToggleRight className="h-7 w-7" /> : <ToggleLeft className="h-7 w-7" />}
      </button>
    </div>
  );
}

export default function Settings() {
  const { toast } = useApp();
  const [bank, setBank] = useState({ name: 'Heritage Credit Solution', email: 'support@heritagecs.ng', phone: '0700 HERITAGE' });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Institution profile" subtitle="Appears on statements and customer receipts" />
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            toast('success', 'Profile saved', 'Institution details updated across the platform (simulated).');
          }}
        >
          <TextInput label="Institution name" value={bank.name} onChange={(v) => setBank({ ...bank, name: v })} />
          <TextInput label="Support email" type="email" value={bank.email} onChange={(v) => setBank({ ...bank, email: v })} />
          <TextInput label="Support phone" value={bank.phone} onChange={(v) => setBank({ ...bank, phone: v })} />
          <div className="flex justify-end">
            <Button type="submit" variant="secondary">Save changes</Button>
          </div>
        </form>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader title="Loan policy" subtitle="Default pricing applied to new applications" />
          <div className="grid grid-cols-2 gap-4 p-5">
            <SelectInput
              label="Base monthly interest"
              value="5"
              onChange={() => toast('info', 'Rate updated', 'New applications will use the selected rate (simulated).')}
              options={[
                { value: '4', label: '4% per month' },
                { value: '5', label: '5% per month' },
                { value: '6', label: '6% per month' },
              ]}
            />
            <SelectInput
              label="Maximum tenure"
              value="12"
              onChange={() => toast('info', 'Tenure updated', 'New applications capped at the selected tenure (simulated).')}
              options={[
                { value: '6', label: '6 months' },
                { value: '12', label: '12 months' },
                { value: '18', label: '18 months' },
              ]}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Notifications" subtitle="Operational alerts for administrators" />
          <div className="divide-y divide-black/[0.04]">
            <ToggleRow title="Large deposit alerts" body="Notify compliance when a deposit exceeds ₦1,000,000." defaultOn />
            <ToggleRow title="Overdue loan reminders" body="Daily digest of loans that miss their due date." defaultOn />
            <ToggleRow title="New staff sign-in alerts" body="Email the administrator when a staff member signs in from a new device." />
          </div>
        </Card>

        <Card>
          <CardHeader title="Security" subtitle="Portal access controls" />
          <div className="divide-y divide-black/[0.04]">
            <ToggleRow title="Two-factor authentication" body="Require an OTP from staff before accessing the admin portal." defaultOn onChange={() => toast('info', '2FA setting changed', 'Staff will be prompted at next sign-in (simulated).')} />
            <ToggleRow title="Session timeout" body="Automatically sign out idle staff after 15 minutes." defaultOn />
          </div>
        </Card>

        <div className="flex items-center gap-2 px-1 text-[11px] text-ink-muted">
          <Building2 className="h-3.5 w-3.5" /> Heritage Credit Solution — licensed microfinance bank (demo).
          <Bell className="h-3.5 w-3.5 ml-2" /> <Lock className="h-3.5 w-3.5" />
        </div>
      </div>
    </div>
  );
}
