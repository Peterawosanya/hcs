import { useState } from 'react';
import { formatDate, randomRef } from '@/lib/format';
import { useCustomer } from './useCustomer';
import type { Goal } from './model';
import { Dialog, Progress, Review } from './UI';
export default function Savings() {
  const { goals, setGoals, money, announce, hidden } = useCustomer();
  const [create, setCreate] = useState(false);
  const [goal, setGoal] = useState<Goal>();
  const [amount, setAmount] = useState('');
  const [review, setReview] = useState(false);
  const [frequency, setFrequency] = useState<Goal['frequency']>('monthly');
  return (
    <div className="narrow stack">
      <div className="between">
        <h2>Savings goals</h2>
        <button
          className="soft"
          disabled={hidden}
          onClick={() => setCreate(true)}
        >
          New goal
        </button>
      </div>
      {goals.map((g) => (
        <section key={g.id}>
          <div className="between">
            <b>{g.name}</b>
            <strong>{money(g.balance)}</strong>
          </div>
          <Progress label={g.name} max={g.target} value={g.balance} />
          <div className="between">
            <p>
              {g.frequency} · Target {money(g.target)}
            </p>
            <button
              disabled={hidden}
              className="accent"
              onClick={() => {
                setAmount('');
                setGoal(g);
              }}
            >
              Top up
            </button>
          </div>
          {g.planned && g.target > g.balance && (
            <small>
              Planned · {formatDate(g.planned.date)} ·{' '}
              {money(Math.min(g.planned.amount, g.target - g.balance))}
            </small>
          )}
        </section>
      ))}
      {!goals.length && <p>Set a target to start saving.</p>}
      {create && (
        <Dialog title="New goal" close={() => setCreate(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              setGoals((list) => [
                ...list,
                {
                  id: randomRef('GOAL'),
                  name: String(data.get('name')).trim(),
                  balance: 0,
                  frequency,
                  target: Number(data.get('target')),
                },
              ]);
              setCreate(false);
              announce('Demo goal added');
            }}
          >
            <label>
              Goal name
              <input
                name="name"
                required
                minLength={3}
                pattern=".*\S.*\S.*\S.*"
              />
            </label>
            <label>
              Target (₦)
              <input
                type="number"
                required
                min={5000}
                step="0.01"
                name="target"
              />
            </label>
            <label>
              Frequency
              <select
                value={frequency}
                onChange={(e) =>
                  setFrequency(e.target.value as Goal['frequency'])
                }
              >
                {['daily', 'weekly', 'monthly'].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <button className="primary">Create plan</button>
          </form>
        </Dialog>
      )}
      {goal && !review && (
        <Dialog title={'Top up ' + goal.name} close={() => setGoal(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              setReview(true);
            }}
          >
            <label>
              Amount (₦)
              <input
                type="number"
                required
                step="0.01"
                min={500}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <button className="primary">Review top-up</button>
          </form>
        </Dialog>
      )}
      {goal && review && (
        <Review
          move={{
            type: 'debit',
            channel: 'savings',
            narration: 'Savings · ' + goal.name,
            amount: Number(amount),
            fee: 0,
          }}
          close={() => {
            setGoal(undefined);
            setReview(false);
          }}
          done={() =>
            setGoals((list) =>
              list.map((g) =>
                g.id === goal.id
                  ? {
                      ...g,
                      balance: g.balance + Number(amount),
                      planned:
                        g.planned && g.planned.amount > Number(amount)
                          ? {
                              ...g.planned,
                              amount: g.planned.amount - Number(amount),
                            }
                          : undefined,
                    }
                  : g,
              ),
            )
          }
        />
      )}
    </div>
  );
}
