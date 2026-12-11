import { useState } from 'react';
import { ArrowUpRight, Banknote, Smartphone, Info, CheckCircle2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Modal, SelectInput, SimulatedNote, Tabs, TextInput } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { demoCustomer } from '@/data/customerDemo';
import { formatNaira, randomRef } from '@/lib/format';

const BENEFICIARIES = [
  { name: 'Adewale Sam', bank: 'GTBank', account: '0123456789' },
  { name: 'Mama Nkechi Ventures', bank: 'Access Bank', account: '0987654321' },
  { name: 'Kudi Express', bank: 'Kuda MFB', account: '2011223344' },
];

export default function Transfers() {
  const { simulatedBalance, applyBalanceDelta, toast } = useApp();
  const [tab, setTab] = useState('hcs');
  const [mode, setMode] = useState('new');
  const [beneficiary, setBeneficiary] = useState(BENEFICIARIES[0].name);
  const [account, setAccount] = useState('');
  const [bank, setBank] = useState('GTBank');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<'form' | 'review' | 'done'>('form');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState('');

  const value = Number(amount.replace(/[^\d.]/g, ''));
  const fee = tab === 'bank' ? 50 : 0;

  const validate = () => {
    const errs: Record<string, string> = {};
    if (tab === 'hcs' && mode === 'new' && account.replace(/\D/g, '').length !== 10)
      errs.account = 'Enter a valid 10-digit account number';
    if (tab === 'bank' && account.replace(/\D/g, '').length !== 10) errs.account = 'Enter a valid 10-digit account number';
    if (!value || value < 100) errs.amount = 'Minimum transfer is ₦100';
    if (value + fee > simulatedBalance) errs.amount = 'Insufficient wallet balance for this amount plus fee';
    if (pin.length !== 4) errs.pin = 'Enter your 4-digit PIN';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const review = () => {
    if (!validate()) return;
    setStep('review');
  };

  const confirm = () => {
    const ref = randomRef('TRF');
    applyBalanceDelta(-(value + fee));
    setReceipt(ref);
    setStep('done');
  };

  const reset = () => {
    setStep('form');
    setAmount('');
    setNote('');
    setPin('');
    setAccount('');
    toast('success', 'Transfer successful (simulated)', 'Your wallet has been debited in the demo ledger only.');
  };

  const recipientName = tab === 'hcs' && mode === 'saved' ? beneficiary : 'Recipient';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="p-4">
            <Tabs
              tabs={[
                { id: 'hcs', label: 'To HCS account' },
                { id: 'bank', label: 'To other banks' },
              ]}
              active={tab}
              onChange={setTab}
            />
          </div>

          {step === 'done' ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success-50 text-success-500">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <p className="mt-4 font-display text-lg font-bold text-ink">Transfer successful</p>
              <p className="mt-1 text-sm text-ink-muted">
                {formatNaira(value + fee)} debited · {recipientName}
              </p>
              <p className="mt-3 rounded-lg bg-surface-alt px-4 py-2 font-mono text-xs text-ink-soft">Ref {receipt}</p>
              <p className="mt-4 max-w-xs text-[11px] leading-relaxed text-ink-muted">
                Demonstration only — no real transfer was made and no funds left any account.
              </p>
              <Button variant="secondary" className="mt-6" onClick={reset}>
                Make another transfer
              </Button>
            </div>
          ) : step === 'review' ? (
            <div className="max-w-md space-y-5 px-5 pb-5">
              <div className="rounded-xl bg-surface-alt p-6 text-center">
                <p className="text-xs text-ink-muted">You are sending</p>
                <p className="mt-2 font-display text-3xl font-bold text-ink">{formatNaira(value)}</p>
                <p className="mt-1 text-xs text-ink-muted">Fee {formatNaira(fee)} · Total {formatNaira(value + fee)}</p>
              </div>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-xs text-ink-muted">Recipient</dt>
                  <dd className="font-medium text-ink">{recipientName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-xs text-ink-muted">Account</dt>
                  <dd className="font-mono text-xs font-medium text-ink">{account || BENEFICIARIES.find((b) => b.name === beneficiary)?.account}</dd>
                </div>
                {tab === 'bank' && (
                  <div className="flex justify-between">
                    <dt className="text-xs text-ink-muted">Bank</dt>
                    <dd className="font-medium text-ink">{bank}</dd>
                  </div>
                )}
                {note && (
                  <div className="flex justify-between">
                    <dt className="text-xs text-ink-muted">Note</dt>
                    <dd className="max-w-40 truncate font-medium text-ink">{note}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-xs text-ink-muted">Status</dt>
                  <dd>
                    <Badge tone="amber">Simulated</Badge>
                  </dd>
                </div>
              </dl>
              <div className="flex gap-3">
                <Button variant="ghost" className="flex-1" onClick={() => setStep('form')}>
                  Edit
                </Button>
                <Button variant="secondary" className="flex-1" onClick={confirm}>
                  Confirm transfer
                </Button>
              </div>
            </div>
          ) : (
            <form
              className="max-w-md space-y-4 px-5 pb-5"
              onSubmit={(e) => {
                e.preventDefault();
                review();
              }}
            >
              {tab === 'hcs' && (
                <SelectInput
                  label="Recipient"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: 'new', label: 'New HCS account' },
                    { value: 'saved', label: 'Saved beneficiary' },
                  ]}
                />
              )}
              {tab === 'hcs' && mode === 'saved' ? (
                <SelectInput
                  label="Beneficiary"
                  value={beneficiary}
                  onChange={setBeneficiary}
                  options={BENEFICIARIES.map((b) => ({ value: b.name, label: `${b.name} · ${b.bank}` }))}
                />
              ) : (
                <TextInput
                  label="Account number"
                  required
                  inputMode="numeric"
                  maxLength={10}
                  value={account}
                  onChange={setAccount}
                  placeholder="0123456789"
                  error={errors.account}
                />
              )}
              {tab === 'bank' && (
                <SelectInput
                  label="Bank"
                  value={bank}
                  onChange={setBank}
                  options={['GTBank', 'Access Bank', 'Zenith Bank', 'UBA', 'First Bank', 'Kuda MFB', 'Opay'].map((b) => ({ value: b, label: b }))}
                />
              )}
              <TextInput
                label="Amount (NGN)"
                required
                inputMode="numeric"
                value={amount}
                onChange={setAmount}
                placeholder="25,000"
                error={errors.amount}
                hint={`Available ${formatNaira(simulatedBalance)} · fee ${formatNaira(fee)}`}
              />
              <TextInput label="Note (optional)" value={note} onChange={setNote} placeholder="e.g. Rent contribution" />
              <TextInput
                label="Transaction PIN"
                required
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={setPin}
                placeholder="••••"
                error={errors.pin}
                hint="Demo hint: any 4 digits works"
              />
              <div className="flex items-start gap-2 rounded-lg bg-info-50 p-3 text-[11px] leading-relaxed text-info-700">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Simulated flow — no real funds move and recipients are fictional.
              </div>
              <Button type="submit" variant="secondary" className="w-full">
                <ArrowUpRight className="h-4 w-4" /> Continue
              </Button>
            </form>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Recent beneficiaries" subtitle="Frequently paid on the demo" />
          <ul className="space-y-1 p-3">
            {BENEFICIARIES.map((b) => (
              <li key={b.account} className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-black/[0.03]">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  {b.name.startsWith('Mama') ? <Banknote className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{b.name}</p>
                  <p className="text-[11px] text-ink-muted">
                    {b.bank} · {b.account}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-5">
            <SimulatedNote />
          </div>
        </Card>
      </div>
    </div>
  );
}
