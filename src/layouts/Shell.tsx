import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Wallet,
  Landmark,
  ArrowLeftRight,
  PiggyBank,
  Download,
  ArrowUpFromLine,
  CheckCircle2,
  UserCog,
  FileBarChart,
  Settings,
  Menu,
  X,
  Building2,
  Home,
  CreditCard,
  Send,
  Receipt,
  Bell,
  UserRound,
  ChevronDown,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Avatar } from '@/components/ui';

/* ---------- Logo ---------- */

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 shadow-soft">
        <Building2 className="h-5 w-5 text-white" strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span className={`block font-display text-sm font-bold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>
          Heritage Credit
        </span>
        <span className={`block text-[10px] font-semibold uppercase tracking-[0.18em] ${dark ? 'text-white/50' : 'text-ink-muted'}`}>
          Solution
        </span>
      </span>
    </div>
  );
}

/* ---------- Nav config ---------- */

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/accounts', label: 'Accounts', icon: Wallet },
  { to: '/admin/loans', label: 'Loans', icon: Landmark },
  { to: '/admin/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/admin/deposits', label: 'Deposits', icon: Download },
  { to: '/admin/withdrawals', label: 'Withdrawals', icon: ArrowUpFromLine },
  { to: '/admin/savings', label: 'Savings', icon: PiggyBank },
  { to: '/admin/approvals', label: 'Approvals', icon: CheckCircle2 },
  { to: '/admin/staff', label: 'Staff', icon: UserCog },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const customerNav: NavItem[] = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/accounts', label: 'My Accounts', icon: Wallet },
  { to: '/app/wallet', label: 'Wallet', icon: CreditCard },
  { to: '/app/transfers', label: 'Transfers', icon: Send },
  { to: '/app/payments', label: 'Payments', icon: Receipt },
  { to: '/app/savings', label: 'Savings', icon: PiggyBank },
  { to: '/app/loans', label: 'My Loans', icon: Landmark },
  { to: '/app/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
];

/* ---------- Sidebar ---------- */

function Sidebar({
  items,
  open,
  onClose,
  footer,
}: {
  items: NavItem[];
  open: boolean;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-[2px] lg:hidden animate-fade-in" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink transition-transform duration-300 ease-out lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo dark />
          <button onClick={onClose} className="rounded-md p-1 text-white/60 hover:text-white lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 scrollbar-thin">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-soft'
                    : 'text-white/60 hover:bg-white/[0.07] hover:text-white'
                }`
              }
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">{footer}</div>
      </aside>
    </>
  );
}

/* ---------- Portal switch ---------- */

function PortalSwitch({ className = '' }: { className?: string }) {
  const { portal, setPortal } = useApp();
  const navigate = useNavigate();
  return (
    <div className={`flex items-center rounded-lg bg-black/[0.05] p-1 text-xs font-semibold ${className}`}>
      {(
        [
          ['admin', 'Admin'],
          ['customer', 'Customer'],
        ] as const
      ).map(([key, label]) => (
        <button
          key={key}
          onClick={() => {
            setPortal(key);
            navigate(key === 'admin' ? '/admin' : '/app');
          }}
          className={`rounded-md px-3 py-1.5 transition-all ${
            portal === key ? 'bg-white text-ink shadow-soft' : 'text-ink-muted hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Shell ---------- */

export function Shell({
  variant,
  title,
  subtitle,
  user,
}: {
  variant: 'admin' | 'customer';
  title: string;
  subtitle?: string;
  user: { name: string; role: string };
  children?: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
    setUserMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const items = variant === 'admin' ? adminNav : customerNav;
  const badgeCount = variant === 'customer' ? 4 : 0;

  return (
    <div className="min-h-screen bg-surface-alt">
      <Sidebar
        items={items}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        footer={
          variant === 'admin' ? (
            <div className="flex items-center gap-2 rounded-lg bg-white/[0.06] p-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-400" />
              <p className="text-[11px] leading-snug text-white/60">
                Staff access is role-based and fully audited.
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg bg-white/[0.06] p-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-400" />
              <p className="text-[11px] leading-snug text-white/60">Deposits insured by NDIC. Prototype demo.</p>
            </div>
          )
        }
      />

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-black/5 bg-white/90 px-4 backdrop-blur-md md:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-md p-2 text-ink-soft transition hover:bg-black/5 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-base font-bold tracking-tight text-ink md:text-lg">{title}</h1>
            {subtitle && <p className="hidden truncate text-xs text-ink-muted sm:block">{subtitle}</p>}
          </div>
          <PortalSwitch className="hidden sm:flex" />
          {variant === 'customer' && (
            <button
              onClick={() => navigate('/app/notifications')}
              className="relative rounded-md p-2 text-ink-soft transition hover:bg-black/5"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {badgeCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-500 text-[9px] font-bold text-white">
                  {badgeCount}
                </span>
              )}
            </button>
          )}
          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-lg p-1.5 transition hover:bg-black/5"
            >
              <Avatar name={user.name} className="h-8 w-8" />
              <span className="hidden text-left md:block">
                <span className="block text-xs font-bold text-ink">{user.name}</span>
                <span className="block text-[10px] text-ink-muted">{user.role}</span>
              </span>
              <ChevronDown className="hidden h-4 w-4 text-ink-faint md:block" />
            </button>
            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-black/5 bg-white py-1.5 shadow-pop animate-scale-in">
                  <div className="px-4 py-2">
                    <p className="text-xs font-bold text-ink">{user.name}</p>
                    <p className="text-[11px] text-ink-muted">{user.role}</p>
                  </div>
                  <div className="my-1 border-t border-black/5" />
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('/admin/settings');
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-medium text-ink-soft transition hover:bg-black/[0.04]"
                  >
                    <Settings className="h-4 w-4" /> Settings
                  </button>
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('/');
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-medium text-danger-600 transition hover:bg-danger-50"
                  >
                    <LogOut className="h-4 w-4" /> Exit demo
                  </button>
                </div>
              </>
            )}
          </div>
          <PortalSwitch className="sm:hidden" />
        </header>

        <main className="mx-auto max-w-7xl p-4 pb-16 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
