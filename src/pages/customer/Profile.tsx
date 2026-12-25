import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Link } from 'react-router-dom';
import { formatDate } from '@/lib/format';
import { useCustomer } from './useCustomer';
import { Dialog, Row, MenuLink } from './UI';
export default function Profile() {
  const { setPortal } = useApp();
  const { profile: p, setProfile, announce, money } = useCustomer();
  const [edit, setEdit] = useState(false);
  const tier = p.kycTier - 1;
  return (
    <div className="narrow stack">
      <div>
        <h2>{p.name}</h2>
        <p>
          Customer since {formatDate(p.joinedAt)} · Tier {p.kycTier}
        </p>
      </div>
      <section>
        <MenuLink to="/app/accounts">Accounts</MenuLink>
        <MenuLink to="/app/transactions">Activity and statements</MenuLink>
        <MenuLink to="/app/cards">Cards and spending limits</MenuLink>
        <MenuLink to="/app/notifications">
          Notifications and preferences
        </MenuLink>
        <MenuLink to="/verify">
          Verify identity
        </MenuLink>
      </section>
      <div>
        <div className="between">
          <h2>Contact details</h2>
          <button className="accent" onClick={() => setEdit(true)}>
            Edit
          </button>
        </div>
        <Row title="Email" value={p.email} />
        <Row title="Phone" value={p.phone} />
        <Row title="Address" value={[p.address, p.city, p.state].join(', ')} />
        <Row title="BVN" value={'•••••' + p.bvn.slice(-6)} />
      </div>
      <details>
        <summary>Account limits</summary>
        <Row
          title="Single deposit"
          value={money([200000, 1000000, 5000000][tier])}
        />
        <Row
          title="Daily transfer"
          value={money([300000, 2000000, 10000000][tier])}
        />
        <Row
          title="Maximum wallet balance"
          value={tier === 2 ? 'Unlimited' : money([1000000, 10000000][tier])}
        />
      </details>
      <MenuLink to="/signup">Create an account</MenuLink>
      <Link className="soft" to="/login">
        Return to sign in
      </Link>
      {(__BOARD_DEMO__ || import.meta.env.VITE_CUSTOMER_ONLY !== 'true') && (
        <Link className="muted" to="/admin" onClick={() => setPortal('admin')}>
          Switch demo portal
        </Link>
      )}
      {edit && (
        <Dialog title="Edit sample details" close={() => setEdit(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              setProfile({
                ...p,
                phone: String(data.get('phone')),
                city: String(data.get('city')),
                address: String(data.get('address')),
              });
              setEdit(false);
              announce('Demo profile updated');
            }}
          >
            {(['phone', 'city', 'address'] as const).map((field) => (
              <label key={field}>
                {field[0].toUpperCase() + field.slice(1)}
                {__BOARD_DEMO__ ? (
                  <select name={field} defaultValue={p[field]}>
                    <option>{p[field]}</option>
                    <option>{{phone: '00000000123', city: 'Lagos', address: '1 Sample Street'}[field]}</option>
                  </select>
                ) : <input
                  required
                  pattern={
                    field === 'phone'
                      ? '(?:[^0-9]*[0-9]){10,}[^0-9]*'
                      : undefined
                  }
                  defaultValue={p[field]}
                  name={field}
                />}
              </label>
            ))}
            <button className="primary">Save changes</button>
          </form>
        </Dialog>
      )}
    </div>
  );
}
