import { useState } from 'react';
import { relativeTime } from '@/lib/format';
import { useCustomer } from './useCustomer';
export default function Notifications() {
  const { notices, setNotices, prefs, setPrefs, hidden } = useCustomer();
  const [unread, setUnread] = useState(false);
  const visible = notices.filter((n) => !unread || !n.read);
  return (
    <div className="narrow stack">
      <div className="between">
        <button
          className="soft"
          aria-pressed={unread}
          onClick={() => setUnread(!unread)}
        >
          {unread ? 'Show all' : 'Unread only'}
        </button>
        <button
          className="accent"
          disabled={!notices.some((n) => !n.read)}
          onClick={() =>
            setNotices((list) => list.map((n) => ({ ...n, read: true })))
          }
        >
          Mark all read
        </button>
      </div>
      <div aria-live="polite">
        {!visible.length && <p>You’re all caught up.</p>}
        {visible.map((n) => (
          <section key={n.id} className="rule">
            <div className="between">
              <b>{n.title}</b>
              <small>{relativeTime(n.createdAt)}</small>
            </div>
            <p>{hidden && n.body.includes('₦') ? 'Amounts hidden' : n.body}</p>
            {!n.read && (
              <button
                className="accent"
                onClick={() =>
                  setNotices((list) =>
                    list.map((i) => (i.id === n.id ? { ...i, read: true } : i)),
                  )
                }
              >
                Mark read
              </button>
            )}
          </section>
        ))}
      </div>
      <h2>Alert preferences</h2>
      {(Object.keys(prefs) as (keyof typeof prefs)[]).map((k) => (
        <label key={k} className="line">
          <input
            type="checkbox"
            checked={prefs[k]}
            onChange={() => setPrefs({ ...prefs, [k]: !prefs[k] })}
          />
          {k}
        </label>
      ))}
    </div>
  );
}
