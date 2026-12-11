import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CreditCard, Info } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Modal, SelectInput, SimulatedNote, Tabs, TextInput } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { demoCustomer } from '@/data/customerDemo';
import { formatNaira, randomRef } from '@/lib/format';

export default function Wallet() {
  const { simulatedBalance, applyBalanceDelta, toast } = useApp();
  const [tab, setTab] = useState('deposit');
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('bank');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const value = Number(amount.replace(/[^\d.]/g, ''));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!value || value < 500) errs.amount = 'Minimum amount is ₦500';
    if (tab === 'withdraw' && value > simulatedBalance) errs.amount = 'Amount exceeds your available balance';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const openConfirm = () => {
    if (!validate()) return;
    setConfirmOpen(true);
  };

  const confirm = () => {
    const isDeposit = tab === 'deposit';
    applyBalanceDelta(isDeposit ? value : -value);
    setConfirmOpen(false);
    setAmount('');
    toast(
      'success',
      isDeposit ? 'Deposit successful (simulated)' : 'Withdrawal successful (simulated)',
      `${formatNaira(value)} ${isDeposit ? 'credited to' : 'debited from'} your wallet · Ref ${randomRef(isDeposit ? 'DEP' : 'WDR')}`,
    );
  };

  const accounts = [
    { label: 'Wallet balance', value: simulatedBalance, icon: <CreditCard className="h-4 w-4 text-brand-500" /> },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5 sm:col-span-2">
          <p className="text-xs font-medium text-ink-muted">Available balance</p>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{formatNaira(simulatedBalance)}</p>
          <p className="mt-1 font-mono text-xs text-ink-muted">{demoCustomer.accountId} · Heritage Credit Solution</p>
        </Card>
        <Card className="flex flex-col justify-center gap-2 p-5">
          {accounts.map((a) => (
            <div key={a.label} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-ink-muted">
                {a.icon} {a.label}
              </span>
              <span className="text-sm font-semibold text-ink">{formatNaira(a.value)}</span>
            </div>
          ))}
          <SimulatedNote />
        </Card>
      </div>

      <Card>
        <div className="p-4">
          <Tabs
            tabs={[
              { id: 'deposit', label: 'Deposit' },
              { id: 'withdraw', label: 'Withdraw' },
            ]}
            active={tab}
            onChange={setTab}
          />
        </div>
        <form
          className="max-w-md space-y-4 px-5 pb-5"
          onSubmit={(e) => {
            e.preventDefault();
            openConfirm();
          }}
        >
          {tab === 'deposit' ? (
            <SelectInput
              label="Fund from"
              value={source}
              onChange={setSource}
              options={[
                { value: 'bank', label: 'Bank transfer (NGN)' },
                { value: 'agent', label: 'HCS agent' },
                { value: 'card', label: 'Debit card' },
              ]}
            />
          ) : (
            <SelectInput
              label="Withdraw to"
              value={source}
              onChange={setSource}
              options={[
                { value: 'bank', label: 'My linked bank account' },
                { value: 'agent', label: 'HCS agent cash-out' },
              ]}
            />
          )}
          <TextInput
            label="Amount (NGN)"
            required
            inputMode="numeric"
            value={amount}
            onChange={setAmount}
            placeholder="10,000"
            error={errors.amount}
            hint={`Available: ${formatNaira(simulatedBalance)}`}
          />
          <div className="flex gap-2">
            {[5000, 10000, 50000].map((v) => (
              <Button key={v} size="sm" variant="ghost" onClick={() => setAmount(String(v))}>
                ₦{v.toLocaleString('en-NG')}
              </Button>
            ))}
          </div>
          <Button type="submit" variant="secondary" className="w-full">
            {tab === 'deposit' ? (
              <>
                <ArrowDownLeft className="h-4 w-4" /> Deposit to wallet
              </>
            ) : (
              <>
                <ArrowUpRight className="h-4 w-4" /> Withdraw from wallet
              </>
            )}
          </Button>
          <div className="flex items-start gap-2 rounded-lg bg-info-50 p-3 text-[11px] leading-relaxed text-info-700">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            This is a demonstration. No real deposit or withdrawal is processed and no account is debited.
          </div>
        </form>
      </Card>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={tab === 'deposit' ? 'Confirm deposit' : 'Confirm withdrawal'}
        subtitle="Review before you continue"
      >
        <div className="space-y-5">
          <div className="rounded-xl bg-surface-alt p-6 text-center">
            <p className="text-xs text-ink-muted">{tab === 'deposit' ? 'You are depositing' : 'You are withdrawing'}</p>
            <p className={`mt-2 font-display text-3xl font-bold ${tab === 'deposit' ? 'text-success-600' : 'text-danger-600'}`}>
              {tab === 'deposit' ? '+' : '−'}
              {formatNaira(value)}
            </p>
          </div>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-xs text-ink-muted">Destination</dt>
              <dd className="font-medium text-ink">{demoCustomer.accountId}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-xs text-ink-muted">Fee</dt>
              <dd className="font-medium text-ink">₦0</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-xs text-ink-muted">Mode</dt>
              <dd className="font-medium capitalize text-ink">{source === 'bank' ? 'Bank transfer' : source === 'agent' ? 'Agent' : 'Card'}</dd>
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
            <Button variant="secondary" className="flex-1" onClick={confirm}>
              {tab === 'deposit' ? 'Deposit' : 'Withdraw'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
