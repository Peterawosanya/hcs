import { useState } from 'react';
import { Zap, Tv, Smartphone, Wifi, CheckCircle2, Info } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Modal, SelectInput, SimulatedNote, TextInput } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { formatNaira, randomRef } from '@/lib/format';

const BILLS = [
  { id: 'electricity', label: 'Electricity (IKEDC / EKEDC)', icon: Zap, providers: ['IKEDC Prepaid', 'IKEDC Postpaid', 'EKEDC Prepaid'], fields: 'Meter number' },
  { id: 'tv', label: 'TV subscription', icon: Tv, providers: ['DSTV', 'GOTV', 'Startimes'], fields: 'Smartcard number' },
  { id: 'airtime', label: 'Airtime', icon: Smartphone, providers: ['MTN', 'Airtel', 'Glo', '9mobile'], fields: 'Phone number' },
  { id: 'data', label: 'Data bundle', icon: Wifi, providers: ['MTN Data', 'Airtel Data', 'Glo Data'], fields: 'Phone number' },
];

export default function Payments() {
  const { simulatedBalance, applyBalanceDelta, toast } = useApp();
  const [billId, setBillId] = useState('electricity');
  const [provider, setProvider] = useState(BILLS[0].providers[0]);
  const [reference, setReference] = useState('');
  const [amount, setAmount] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<string | null>(null);

  const bill = BILLS.find((b) => b.id === billId)!;
  const value = Number(amount.replace(/[^\d.]/g, ''));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (reference.trim().length < 6) errs.reference = `Enter a valid ${bill.fields.toLowerCase()}`;
    if (!value || value < 100) errs.amount = 'Minimum payment is ₦100';
    if (value > simulatedBalance) errs.amount = 'Amount exceeds your wallet balance';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const pay = () => {
    applyBalanceDelta(-value);
    const ref = randomRef('PAY');
    setReceipt(ref);
    setConfirmOpen(false);
    setAmount('');
    setReference('');
    toast('success', 'Payment successful (simulated)', `${bill.label} · ${formatNaira(value)} · Ref ${ref}`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BILLS.map((b) => (
          <button
            key={b.id}
            onClick={() => {
              setBillId(b.id);
              setProvider(b.providers[0]);
              setErrors({});
            }}
            className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-all ${
              billId === b.id ? 'border-brand-500 bg-brand-50 shadow-soft' : 'border-black/5 bg-white shadow-soft hover:shadow-card'
            }`}
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-full ${billId === b.id ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-600'}`}>
              <b.icon className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-ink">{b.label}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title={`Pay ${bill.label}`} subtitle="Bills are settled instantly in the live product" />
          <form
            className="max-w-md space-y-4 px-5 pb-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (validate()) setConfirmOpen(true);
            }}
          >
            <SelectInput
              label="Provider"
              value={provider}
              onChange={setProvider}
              options={bill.providers.map((p) => ({ value: p, label: p }))}
            />
            <TextInput
              label={bill.fields}
              required
              value={reference}
              onChange={setReference}
              placeholder={bill.id === 'electricity' ? '12345678901' : '0803 000 0000'}
              error={errors.reference}
            />
            <TextInput
              label="Amount (NGN)"
              required
              inputMode="numeric"
              value={amount}
              onChange={setAmount}
              placeholder="5,000"
              error={errors.amount}
              hint={`Wallet balance ${formatNaira(simulatedBalance)}`}
            />
            <div className="flex items-start gap-2 rounded-lg bg-info-50 p-3 text-[11px] leading-relaxed text-info-700">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Demonstration only — no biller is contacted and no payment is processed.
            </div>
            <Button type="submit" variant="secondary" className="w-full">
              Pay bill
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-2 p-5">
          {receipt ? (
            <div className="flex h-full flex-col items-center justify-center rounded-xl bg-success-50 p-6 text-center">
              <CheckCircle2 className="h-8 w-8 text-success-500" />
              <p className="mt-3 text-sm font-semibold text-ink">Payment complete</p>
              <p className="mt-1 font-mono text-xs text-ink-muted">Ref {receipt}</p>
              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                A token would be sent to your meter or device instantly in the live product.
              </p>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-center gap-3 rounded-xl bg-surface-alt p-6">
              <p className="text-sm font-semibold text-ink">Why customers love HCS bills</p>
              <ul className="space-y-2 text-xs leading-relaxed text-ink-soft">
                <li>• Zero fees on electricity and airtime top-ups.</li>
                <li>• Instant tokens and confirmations, 24/7.</li>
                <li>• Scheduled auto-payments for rent and subscriptions.</li>
              </ul>
              <SimulatedNote className="mt-2" />
            </div>
          )}
        </Card>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirm payment" subtitle={`${bill.label} · ${provider}`}>
        <div className="space-y-5">
          <div className="rounded-xl bg-surface-alt p-6 text-center">
            <p className="text-xs text-ink-muted">Amount</p>
            <p className="mt-2 font-display text-3xl font-bold text-ink">{formatNaira(value)}</p>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-xs text-ink-muted">{bill.fields}</dt>
              <dd className="font-mono text-xs font-medium text-ink">{reference}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-xs text-ink-muted">Status</dt>
              <dd>
                <Badge tone="amber">Simulated</Badge>
              </dd>
            </div>
          </dl>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" className="flex-1" onClick={pay}>
              Pay now
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
