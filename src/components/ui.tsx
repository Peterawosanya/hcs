import type { ReactNode } from 'react';
import { X, Search, Loader2, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';

/* ---------- Card ---------- */

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-black/5 bg-white shadow-soft ${className}`}>{children}</div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pt-5">
      <div>
        <h3 className="font-display text-sm font-bold tracking-tight text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Stat card ---------- */

export function StatCard({
  label,
  value,
  delta,
  icon,
  accent = 'brand',
  onClick,
}: {
  label: string;
  value: string;
  delta?: string;
  icon: ReactNode;
  accent?: 'brand' | 'success' | 'info' | 'warning';
  onClick?: () => void;
}) {
  const accents: Record<string, string> = {
    brand: 'bg-brand-50 text-brand-600',
    success: 'bg-success-50 text-success-600',
    info: 'bg-info-50 text-info-600',
    warning: 'bg-warning-50 text-warning-600',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-start justify-between rounded-xl border border-black/5 bg-white p-5 text-left shadow-soft transition-all ${
        onClick ? 'hover:-translate-y-0.5 hover:shadow-card cursor-pointer' : 'cursor-default'
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        <p className="mt-2 font-display text-xl font-bold tracking-tight text-ink md:text-2xl">{value}</p>
        {delta && <p className="mt-1.5 text-xs font-medium text-success-600">{delta}</p>}
      </div>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 ${accents[accent]}`}>
        {icon}
      </span>
    </button>
  );
}

/* ---------- Badges ---------- */

const badgeTones = {
  green: 'bg-success-50 text-success-700 ring-success-500/20',
  orange: 'bg-brand-50 text-brand-700 ring-brand-500/20',
  red: 'bg-danger-50 text-danger-700 ring-danger-500/20',
  amber: 'bg-warning-50 text-warning-700 ring-warning-500/20',
  grey: 'bg-black/[0.04] text-ink-muted ring-black/5',
  blue: 'bg-info-50 text-info-700 ring-info-500/20',
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = 'grey', children, className = '' }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${badgeTones[tone]} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

export const statusTone: Record<string, BadgeTone> = {
  active: 'green',
  successful: 'green',
  approved: 'green',
  repaid: 'green',
  matured: 'blue',
  pending: 'amber',
  dormant: 'grey',
  withdrawn: 'grey',
  rejected: 'red',
  failed: 'red',
  overdue: 'red',
  suspended: 'red',
};

/* ---------- Button ---------- */

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  onClick,
  disabled,
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md';
  className?: string;
  type?: 'button' | 'submit';
  onClick?: () => void;
  disabled?: boolean;
}) {
  const variants = {
    primary: 'bg-ink text-white hover:bg-black shadow-soft',
    secondary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-soft',
    ghost: 'bg-black/[0.04] text-ink hover:bg-black/[0.08]',
    danger: 'bg-danger-500 text-white hover:bg-danger-600 shadow-soft',
    success: 'bg-success-500 text-white hover:bg-success-600 shadow-soft',
  };
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm' };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

/* ---------- Inputs ---------- */

export function TextInput({
  value,
  onChange,
  placeholder,
  label,
  type = 'text',
  error,
  hint,
  required,
  inputMode,
  readOnly,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label?: string;
  type?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  readOnly?: boolean;
  inputMode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email';
  maxLength?: number;
}) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-ink-soft">
          {label}
          {required && <span className="text-danger-500"> *</span>}
        </span>
      )}
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        inputMode={inputMode}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 ${
          error ? 'border-danger-500' : 'border-black/10'
        }`}
      />
      {error ? (
        <span className="mt-1 block text-xs font-medium text-danger-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function SelectInput({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  label?: string;
}) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-xs font-semibold text-ink-soft">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-lg border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-black/10 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-ink-faint focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
      />
    </div>
  );
}

/* ---------- Tabs ---------- */

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: string; label: string; count?: number }>;
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-lg bg-black/[0.04] p-1 scrollbar-thin">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
            active === t.id ? 'bg-white text-ink shadow-soft' : 'text-ink-muted hover:text-ink'
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active === t.id ? 'bg-brand-50 text-brand-600' : 'bg-black/[0.06] text-ink-muted'}`}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ---------- Modal ---------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative z-10 w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-t-2xl bg-white p-6 shadow-pop scrollbar-thin sm:rounded-2xl animate-scale-in`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-ink">{title}</h3>
            {subtitle && <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-ink-faint transition hover:bg-black/5 hover:text-ink"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Table ---------- */

export function Table({
  head,
  children,
}: {
  head: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-black/5">
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/[0.04]">{children}</tbody>
      </table>
    </div>
  );
}

/* ---------- States ---------- */

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black/[0.04] text-ink-faint">
        {icon}
      </div>
      <p className="mt-4 text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TableSpinner({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14">
      <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      <p className="text-xs font-medium text-ink-muted">Loading records…</p>
      <span className="sr-only">{rows} rows</span>
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-50 text-danger-500">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="mt-4 text-sm font-semibold text-ink">Something went wrong</p>
      <p className="mt-1 max-w-xs text-xs text-ink-muted">
        We could not load this data. Check your connection and try again.
      </p>
      {onRetry && (
        <Button variant="ghost" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/* ---------- Pagination ---------- */

export function Pagination({
  page,
  pageCount,
  onPage,
}: {
  page: number;
  pageCount: number;
  onPage: (p: number) => void;
}) {
  if (pageCount <= 1) return null;
  return (
    <div className="flex items-center justify-between px-5 py-3">
      <p className="text-xs text-ink-muted">
        Page {page} of {pageCount}
      </p>
      <div className="flex gap-1">
        <button
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
          className="rounded-md border border-black/10 bg-white p-1.5 text-ink-soft transition hover:bg-black/[0.04] disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => onPage(page + 1)}
          disabled={page === pageCount}
          className="rounded-md border border-black/10 bg-white p-1.5 text-ink-soft transition hover:bg-black/[0.04] disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/* ---------- Avatar ---------- */

const avatarPalette = [
  'bg-brand-100 text-brand-700',
  'bg-success-50 text-success-700',
  'bg-info-50 text-info-700',
  'bg-warning-50 text-warning-700',
];

export function Avatar({ name, className = '' }: { name: string; className?: string }) {
  const idx = name.split(' ').reduce((s, w) => s + w.charCodeAt(0), 0) % avatarPalette.length;
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarPalette[idx]} ${className}`}
    >
      {name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()}
    </span>
  );
}

/* ---------- Simulated banner ---------- */

export function SimulatedNote({ className = '' }: { className?: string }) {
  return (
    <p className={`text-[11px] font-medium text-ink-muted ${className}`}>
      Demonstration only — no real money moves.
    </p>
  );
}
