import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Wallet,
  Landmark,
  Receipt,
  TrendingUp,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader, StatCard, Badge, Table, EmptyState } from '@/components/ui';
import {
  customers,
  loans,
  portfolioByStatus,
  totals,
  transactions,
  monthlyDisbursement,
  txnVolumeByDay,
} from '@/data/mock';
import { formatNaira, relativeTime } from '@/lib/format';

const CHART_TIP = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid rgba(0,0,0,0.06)',
    boxShadow: '0 12px 40px rgba(23,23,23,0.14)',
    fontSize: 12,
  },
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 700);
    return () => window.clearTimeout(t);
  }, []);

  const recent = transactions.slice(0, 6);
  const recentActivities = [
    ...loans.slice(0, 3).map((l) => ({
      time: l.appliedAt,
      text: `${l.customerName} applied for a ${formatNaira(l.amount)} loan`,
      kind: 'loan' as const,
    })),
    ...customers.slice(0, 3).map((c) => ({
      time: c.joinedAt,
      text: `${c.name} completed onboarding (KYC Tier ${c.kycTier})`,
      kind: 'customer' as const,
    })),
  ].sort((a, b) => +new Date(b.time) - +new Date(a.time));

  const skeleton = (
    <div className="animate-pulse rounded-xl border border-black/5 bg-white p-5 shadow-soft">
      <div className="h-3 w-24 rounded bg-black/[0.06]" />
      <div className="mt-3 h-7 w-36 rounded bg-black/[0.06]" />
    </div>
  );

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <>
            {skeleton}
            {skeleton}
            {skeleton}
          </>
        ) : (
          <>
            <StatCard
              label="Total Customers"
              value={totals.totalCustomers.toLocaleString('en-NG')}
              delta="+18.4% this month"
              icon={<Users className="h-5 w-5" />}
              onClick={() => navigate('/admin/customers')}
            />
            <StatCard
              label="Total Deposits"
              value={formatNaira(totals.totalDeposits, { compact: true })}
              delta="+7.2% this month"
              icon={<Wallet className="h-5 w-5" />}
              accent="success"
              onClick={() => navigate('/admin/accounts')}
            />
            <StatCard
              label="Outstanding Loans"
              value={formatNaira(totals.outstandingLoans, { compact: true })}
              delta="+11.9% this month"
              icon={<Landmark className="h-5 w-5" />}
              accent="warning"
              onClick={() => navigate('/admin/loans')}
            />
          </>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <>
            {skeleton}
            {skeleton}
            {skeleton}
          </>
        ) : (
          <>
            <StatCard
              label="Active Loans"
              value={totals.activeLoans.toLocaleString('en-NG')}
              delta="94% in good standing"
              icon={<Receipt className="h-5 w-5" />}
              onClick={() => navigate('/admin/loans')}
            />
            <StatCard
              label="Total Repayments"
              value={formatNaira(totals.totalRepayments, { compact: true })}
              delta="+9.6% vs last month"
              icon={<TrendingUp className="h-5 w-5" />}
              accent="success"
              onClick={() => navigate('/admin/reports')}
            />
            <StatCard
              label="Daily Transactions"
              value={totals.dailyTransactions.toLocaleString('en-NG')}
              delta="Live across all channels"
              icon={<Activity className="h-5 w-5" />}
              accent="info"
              onClick={() => navigate('/admin/transactions')}
            />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Loan portfolio — disbursement vs repayment"
            subtitle="Last 7 months (NGN)"
          />
          <div className="h-72 px-2 pb-4 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyDisbursement} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="disb" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F47A20" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#F47A20" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="rep" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#12B76A" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#12B76A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#8A8A8A' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#8A8A8A' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatNaira(v, { compact: true })}
                />
                <Tooltip
                  {...CHART_TIP}
                  formatter={(value, name) => [formatNaira(Number(value)), name === 'disbursed' ? 'Disbursed' : 'Repaid']}
                />
                <Legend
                  formatter={(v: string) => (v === 'disbursed' ? 'Disbursed' : 'Repaid')}
                  iconType="circle"
                  wrapperStyle={{ fontSize: 11 }}
                />
                <Area type="monotone" dataKey="disbursed" stroke="#F47A20" strokeWidth={2.5} fill="url(#disb)" />
                <Area type="monotone" dataKey="repaid" stroke="#12B76A" strokeWidth={2.5} fill="url(#rep)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Portfolio by status" subtitle="Share of loan book" />
          <div className="h-72 px-2 pb-4 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={portfolioByStatus}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {portfolioByStatus.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip {...CHART_TIP} formatter={(value) => formatNaira(Number(value))} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Transaction analytics" subtitle="Inflow vs outflow this week (NGN)" />
          <div className="h-64 px-2 pb-4 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={txnVolumeByDay} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#8A8A8A' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#8A8A8A' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatNaira(v, { compact: true })}
                />
                <Tooltip
                  {...CHART_TIP}
                  cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                  formatter={(value, name) => [formatNaira(Number(value)), name === 'inflow' ? 'Inflow' : 'Outflow']}
                />
                <Legend formatter={(v: string) => (v === 'inflow' ? 'Inflow' : 'Outflow')} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="inflow" fill="#F47A20" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="outflow" fill="#171717" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Recent activities" subtitle="Across the institution" />
          <ul className="space-y-1 px-3 pb-4 pt-2">
            {recentActivities.map((a, i) => (
              <li key={i} className="flex items-start gap-3 rounded-lg px-2 py-2.5 transition hover:bg-black/[0.03]">
                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${a.kind === 'loan' ? 'bg-brand-500' : 'bg-success-500'}`} />
                <div className="min-w-0">
                  <p className="text-xs font-medium leading-relaxed text-ink">{a.text}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">{relativeTime(a.time)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Recent transactions */}
      <Card>
        <CardHeader
          title="Recent transactions"
          subtitle="Latest activity across all customers"
          action={
            <button
              onClick={() => navigate('/admin/transactions')}
              className="flex items-center gap-1 text-xs font-semibold text-brand-600 transition hover:gap-1.5"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        />
        {recent.length === 0 ? (
          <EmptyState icon={<Receipt className="h-5 w-5" />} title="No transactions yet" body="Transactions will appear here as customers use their accounts." />
        ) : (
          <Table head={['Customer', 'Type', 'Channel', 'Amount', 'Status', 'When']}>
            {recent.map((t) => (
              <tr key={t.id} className="transition hover:bg-black/[0.02]">
                <td className="px-5 py-3">
                  <span className="font-medium text-ink">{t.customerName}</span>
                </td>
                <td className="px-5 py-3">
                  <span className={t.type === 'credit' ? 'font-semibold text-success-600' : 'font-semibold text-danger-600'}>
                    {t.type === 'credit' ? '+' : '−'}
                    {formatNaira(t.amount)}
                  </span>
                </td>
                <td className="px-5 py-3 capitalize text-ink-muted">{t.channel}</td>
                <td className="px-5 py-3 text-ink-muted">{t.reference}</td>
                <td className="px-5 py-3">
                  <Badge tone={t.status === 'successful' ? 'green' : t.status === 'pending' ? 'amber' : 'red'}>
                    {t.status}
                  </Badge>
                </td>
                <td className="px-5 py-3 text-ink-muted">{relativeTime(t.createdAt)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
