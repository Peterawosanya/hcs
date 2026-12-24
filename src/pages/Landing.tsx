import { Link } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  ArrowRight,
  LayoutDashboard,
  Smartphone,
  Landmark,
  Users,
  BarChart3,
  Zap,
  CheckCircle2,
} from 'lucide-react';

const features = [
  {
    icon: LayoutDashboard,
    title: 'Real-time admin dashboard',
    body: 'Loan portfolio, deposits, PAR and transaction analytics for every branch — one console for the whole bank.',
  },
  {
    icon: Landmark,
    title: 'Digital lending workflow',
    body: 'Applications, credit review, dual approvals and repayment tracking replace paper files and spreadsheets.',
  },
  {
    icon: Smartphone,
    title: 'Customer mobile banking',
    body: 'Customers can manage their accounts, make transfers and payments, and build savings toward personal goals.',
  },
  {
    icon: Users,
    title: 'Customer 360',
    body: 'KYC tiers, balances, loans and full transaction history for every customer, searchable in seconds.',
  },
  {
    icon: BarChart3,
    title: 'Portfolio insights',
    body: 'Track lending performance, portfolio-at-risk and transaction activity with clear, exportable reports.',
  },
  {
    icon: Zap,
    title: 'Approvals that move fast',
    body: 'Loan, withdrawal and account-opening requests route to the right officer with a full audit trail.',
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-surface-alt">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500">
              <Building2 className="h-5 w-5 text-white" strokeWidth={2.2} />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-sm font-bold tracking-tight text-ink">Heritage Credit</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">Solution</span>
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/access"
              className="rounded-lg px-3 py-2 text-xs font-semibold text-ink-soft transition hover:bg-black/[0.05] sm:text-sm"
            >
              Try customer app
            </Link>
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-white shadow-soft transition hover:bg-black sm:text-sm"
            >
              Open admin portal <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Credit, savings & everyday banking
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.15] tracking-tight text-ink md:text-6xl">
              Backing local ambition with <span className="text-brand-500">finance that moves with you.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft md:text-lg">
              Heritage Credit Solution is a Nigerian microfinance bank focused on practical credit, savings
              and everyday account services. Explore the customer app to see how you can manage money,
              make payments and plan for what comes next.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/access"
                className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-600"
              >
                Try the customer app <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/admin"
                className="flex items-center gap-2 rounded-lg border border-black/10 bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-black/[0.03]"
              >
                Explore the bank portal
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink-muted">
              Interactive prototype with simulated data — no real money, accounts or customer records.
            </p>
          </div>

          {/* Stat strip */}
          <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ['726+', 'Sample customers'],
              ['₦22.5M', 'Sample loans'],
              ['12', 'Modules in the console'],
              ['2', 'Experiences, one platform'],
            ].map(([v, l]) => (
              <div key={l} className="rounded-xl border border-black/5 bg-white p-5 shadow-soft">
                <p className="font-display text-2xl font-bold text-ink">{v}</p>
                <p className="mt-1 text-xs text-ink-muted">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 pb-20 md:px-6">
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-3xl">What the platform unlocks</h2>
        <p className="mt-2 max-w-lg text-sm text-ink-muted">
          Every module below is clickable in this prototype, with realistic Nigerian customer data and Naira figures.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="group rounded-xl border border-black/5 bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-base font-bold text-ink">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-24 md:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-ink px-6 py-12 text-center md:py-16">
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl" />
          <div className="relative">
            <h2 className="font-display text-2xl font-bold text-white md:text-4xl">Ready to see it in action?</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/60">
              Open either experience and click through the full journey — onboarding, lending, savings and payments.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/admin" className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600">
                <LayoutDashboard className="h-4 w-4" /> Admin portal
              </Link>
              <Link to="/access" className="flex items-center gap-2 rounded-lg bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20">
                <Smartphone className="h-4 w-4" /> Customer app
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-white/40">
              {['No sign-in needed', 'Simulated data only', 'Desktop, tablet & mobile'].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-black/5 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-ink-muted md:flex-row md:px-6">
          <span className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-brand-500" />             Heritage Credit Solution — credit, savings and customer banking
          </span>
          <span>Deposits insured by NDIC (illustrative) · Demo build {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
