import { CustomerFrame } from '@/layouts/CustomerFrame';
import { Suspense, useState, useEffect, useRef } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import {
  Sun,
  Moon,
  Bell,
  ArrowLeftRight,
  House,
  CalendarDays,
  PiggyBank,
  CreditCard,
  UserRound,
  Landmark,
  Plus,
  History,
} from 'lucide-react';
import { initials } from '@/lib/format';
import { CustomerContext, useCustomerState } from './useCustomer';
import { Dialog, Notice, Skeleton, PageBoundary } from './UI';
import { RepaymentReview } from './Repayments';
import Move from './Move';
import './customer.css';

function Mark() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
      <path fill="var(--orange)" d="M3 4h8v9h10V4h8v24h-8V18H11v10H3Z" />
      <path d="M13 13h6l-6 5z" fill="var(--paper)" />
    </svg>
  );
}
const links = [
  ['', 'Home', House],
  ['loans', 'Loans', CalendarDays],
  ['move', 'Move money', ArrowLeftRight],
  ['savings', 'Savings', PiggyBank],
  ['transactions', 'Activity', History],
  ['cards', 'Cards', CreditCard],
  ['accounts', 'Accounts', Landmark],
  ['profile', 'Profile', UserRound],
] as const;

export function CustomerShell() {
  const customer = useCustomerState();
  const { profile, notices, simulated, offline, blocked } = customer;
  const [move, setMove] = useState(false);
  const { pathname } = useLocation();
  const [query, setQuery] = useSearchParams();
  const [dark, setDark] = useState(
    () => localStorage.getItem('heritage-theme') === 'dark',
  );
  const view = pathname.split('/')[2] || '';
  const active = ['transfers', 'wallet', 'payments'].includes(view)
    ? 'move'
    : view;
  const title =
    links.find(([path]) => path === active)?.[1] ||
    {
      notifications: 'Notifications',
      stories: 'UI stories',
      access: 'Account access',
    }[view] ||
    'Home';
  const main = useRef<HTMLElement>(null);
  const story = import.meta.env.DEV ? query.get('state') : null;
  const theme = import.meta.env.DEV ? query.get('theme') : null;
  const isDark = theme ? theme === 'dark' : dark;
  const unread = notices.filter((n) => !n.read).length;
  useEffect(() => {
    setMove(false);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
    const oldTitle = document.title;
    document.title = title + ' · Heritage';
    return () => {
      document.title = oldTitle;
    };
  }, [pathname, title]);
  if (!view) return (
    <CustomerContext.Provider value={customer}>
      <Suspense fallback={<Skeleton />}>
        <CustomerFrame dark={isDark} toggle={toggle} />
      </Suspense>
    </CustomerContext.Provider>
  );
  if (!simulated)
    return (
      <div className="hc">
        <Notice state="unavailable" retry={() => window.location.reload()} />
      </div>
    );
  const regionStory = [
    'stale',
    'balance-unavailable',
    'processing',
    'offline',
    'overdue',
  ].includes(story ?? '');
  const paused =
    blocked &&
    ['wallet', 'payments', 'transfers', 'savings', 'cards'].includes(view);
  function toggle() {
    if (theme) {
      query.set('theme', isDark ? 'light' : 'dark');
      setQuery(query, { replace: true });
    } else {
      localStorage.setItem('heritage-theme', dark ? 'light' : 'dark');
      setDark(!dark);
    }
  }
  return (
    <CustomerContext.Provider value={customer}>
      <div className="hc" data-theme={isDark ? 'dark' : 'light'}>
        <button className="skip" onClick={() => main.current?.focus()}>
          Skip to content
        </button>
        <aside className="side">
          <Link className="brand line" to="/app">
            <Mark />
            Heritage
          </Link>
          <nav aria-label="Main">
            {links.map(([path, label, Icon], i) => (
              <Link
                aria-current={active === path ? 'page' : undefined}
                className={'navItem n' + i}
                key={path}
                to={'/app' + (path ? '/' + path : '')}
              >
                <Icon />
                {label}
              </Link>
            ))}
          </nav>
          <Link className="line person" to="/app/profile">
            <b>{initials(profile.name)}</b>
            <span>
              {profile.name}
              <small>Personal account</small>
            </span>
          </Link>
        </aside>
        <section className="workspace">
          <header className="between top">
            <h1 className="line">
              <Mark />
              {title}
            </h1>
            <div className="line">
              <span className="demo">Demo</span>
              <button
                className="iconBtn"
                aria-label={isDark ? 'Use light theme' : 'Use dark theme'}
                onClick={toggle}
              >
                {isDark ? <Sun /> : <Moon />}
              </button>
              <Link
                className="iconBtn bell"
                aria-label={'Notifications, ' + unread + ' unread'}
                to="/app/notifications"
              >
                <Bell />
                {!!unread && <i />}
              </Link>
            </div>
          </header>
          {offline && (
            <div className="notice" role="alert">
              You’re offline. Payments are paused until you reconnect.
            </div>
          )}
          <main ref={main} id="customer-content" tabIndex={-1}>
            <PageBoundary
              key={
                pathname +
                (query.get('flow') ?? '') +
                (query.get('deposit') ?? '')
              }
            >
              {customer.hidden && view !== '' && (
                <div className="between hiddenHint">
                  <small>Amounts hidden</small>
                  <button
                    className="accent"
                    onClick={() => customer.setHidden(false)}
                  >
                    Show amounts
                  </button>
                </div>
              )}
              <Suspense fallback={<Skeleton />}>
                {customer.hidden &&
                ['cards', 'wallet', 'transfers', 'payments'].includes(view) ? (
                  <p>
                    Show amounts to review fees and limits before continuing.
                  </p>
                ) : (story && !regionStory) || paused ? (
                  <Notice
                    state={paused ? 'unavailable' : story!}
                    subject={title.toLowerCase()}
                    retry={() => {
                      query.delete('state');
                      setQuery(query);
                    }}
                  />
                ) : (
                  <Outlet />
                )}
              </Suspense>
            </PageBoundary>
          </main>
          {move && (
            <Dialog title="Move money" close={() => setMove(false)}>
              <Move />
            </Dialog>
          )}
          <RepaymentReview />
          <span className="sr-only" role="status">
            {customer.status}
          </span>
        </section>
        <nav className="dock" aria-label="Mobile">
          {[0, 1, 2, 3, 7].map((i) => {
            const [path, label, Icon] = links[i];
            return i === 2 ? (
              <button
                key={path}
                className="plus"
                aria-label="Move money"
                onClick={() => setMove(true)}
              >
                <Plus />
              </button>
            ) : (
              <NavLink
                end
                key={path}
                to={path ? '/app/' + path : '/app'}
                aria-label={i === 7 ? 'Account' : i === 3 ? 'Save' : label}
              >
                <Icon />
                {i === 7 ? 'Account' : i === 3 ? 'Save' : label}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </CustomerContext.Provider>
  );
}
