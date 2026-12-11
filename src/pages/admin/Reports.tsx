import { useEffect, useState } from 'react';
import { Download, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Card, CardHeader, StatCard, TableSpinner } from '@/components/ui';
import { customerGrowth, monthlyDisbursement, portfolioByStatus, totals, txnVolumeByDay } from '@/data/mock';
import { formatNaira } from '@/lib/format';
import { useApp } from '@/context/AppContext';

const CHART_TIP = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid rgba(0,0,0,0.06)',
    boxShadow: '0 12px 40px rgba(23,23,23,0.14)',
    fontSize: 12,
  },
};

export default function Reports() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 600);
    return () => window.clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TableSpinner />
          <TableSpinner />
          <TableSpinner />
        </div>
      </div>
    );
  }

  const parRatio = Math.round((portfolioByStatus.find((p) => p.name === 'Overdue')!.value / totals.outstandingLoans) * 100);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Portfolio at risk (PAR)" value={`${Math.min(30, Math.max(2, parRatio))}%`} delta="Overdue vs outstanding" icon={<TrendingUp className="h-5 w-5" />} accent="warning" />
        <StatCard label="7-month repayments" value={formatNaira(totals.totalRepayments, { compact: true })} delta="Jun – Dec" icon={<Download className="h-5 w-5" />} accent="success" />
        <StatCard label="Customer growth" value="+76%" delta="Since June" icon={<Users className="h-5 w-5" />} accent="info" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Customer growth" subtitle="Cumulative accounts, Jun – Dec" />
          <div className="h-64 px-2 pb-4 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={customerGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#8A8A8A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#8A8A8A' }} axisLine={false} tickLine={false} />
                <Tooltip {...CHART_TIP} />
                <Line type="monotone" dataKey="customers" name="Customers" stroke="#F47A20" strokeWidth={2.5} dot={{ r: 3, fill: '#F47A20' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Weekly transaction volume" subtitle="Inflow vs outflow (NGN)" />
          <div className="h-64 px-2 pb-4 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={txnVolumeByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#8A8A8A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#8A8A8A' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => formatNaira(v, { compact: true })} />
                <Tooltip {...CHART_TIP} cursor={{ fill: 'rgba(0,0,0,0.03)' }} formatter={(value, name) => [formatNaira(Number(value)), name === 'inflow' ? 'Inflow' : 'Outflow']} />
                <Legend formatter={(v: string) => (v === 'inflow' ? 'Inflow' : 'Outflow')} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="inflow" fill="#F47A20" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="outflow" fill="#171717" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Regulatory snapshot"
          subtitle="Summarised for CBN returns review — demo figures"
          action={
            <Button variant="ghost" size="sm" onClick={() => toast('success', 'Report queued', 'The full regulatory pack will be emailed as PDF.')}>
              <Download className="h-4 w-4" /> Download pack
            </Button>
          }
        />
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/5">
                {['Metric', 'Sep', 'Oct', 'Nov', 'Dec'].map((h) => (
                  <th key={h} className="whitespace-nowrap px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.04]">
              {monthlyDisbursement.slice(2).map((m, i) => (
                <tr key={m.month} className="transition hover:bg-black/[0.02]">
                  <td className="px-5 py-3 font-medium text-ink">Disbursement — {m.month}</td>
                  <td className="px-5 py-3 text-ink-muted" colSpan={4}>
                    <span className="font-semibold text-ink">{formatNaira(m.disbursed, { compact: true })}</span>
                    <span className="ml-3 text-xs">Repaid {formatNaira(m.repaid, { compact: true })}</span>
                    <span className="sr-only">{i}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
