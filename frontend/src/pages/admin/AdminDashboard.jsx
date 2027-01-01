import React from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { Users, Building2, PackageCheck, AlertTriangle } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader, StatCard } from '../../components/ui/StatCard';
import { Alert, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatLitres, formatDateTime, STATUS_LABELS } from '../../utilities/format';

const PIE_COLORS = ['#ef4444', '#f59e0b', '#6366f1', '#10b981', '#64748b'];

export default function AdminDashboard() {
  const { data, loading, error } = useApiQuery('/admin/overview');

  if (loading) return <Spinner label="Loading platform monitoring overview..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  const m = data?.metrics || {};
  const breakdown = (data?.disputeBreakdown || []).map((item) => ({
    name: STATUS_LABELS[item.status] || item.status,
    value: item.count,
  }));
  const recentLogs = data?.recentLogs || [];
  const recentDisputes = data?.recentDisputes || [];

  return (
    <div>
      <PageHeader
        title="Platform Monitoring"
        description="System-wide metrics computed live across all apartments, suppliers, deliveries, and disputes."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Communities / Suppliers"
          value={`${m.organizationCount || 0} / ${m.supplierCount || 0}`}
          subtext={`${m.userCount || 0} registered users`}
          icon={Building2}
          accent="navy"
        />
        <StatCard
          label="Total Deliveries"
          value={m.deliveryCount || 0}
          subtext={`${m.orderCount || 0} total orders`}
          icon={PackageCheck}
          accent="emerald"
        />
        <StatCard
          label="Est. Shortfall Tracked"
          value={formatLitres(m.totalShortageLitres)}
          subtext={`${m.discrepantCount || 0} discrepant deliveries`}
          icon={Users}
          accent="rose"
        />
        <StatCard
          label="Active Disputes"
          value={m.openDisputeCount || 0}
          subtext="Open or awaiting review"
          icon={AlertTriangle}
          accent="amber"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="dp-card p-5">
          <h2 className="text-base font-bold text-navy-900 mb-3">Dispute Status Breakdown</h2>
          {breakdown.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No disputes recorded yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={breakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                    {breakdown.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="dp-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-navy-900">Recent Disputes</h2>
            <Link to="/disputes" className="text-xs font-semibold text-emerald-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="dp-th">Code</th>
                  <th className="dp-th">Community</th>
                  <th className="dp-th">Supplier</th>
                  <th className="dp-th">Shortfall</th>
                  <th className="dp-th">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentDisputes.map((d) => (
                  <tr key={d._id}>
                    <td className="dp-td font-mono text-xs font-semibold">
                      <Link to={`/disputes/${d._id}`} className="text-emerald-700 hover:underline">
                        {d.disputeCode}
                      </Link>
                    </td>
                    <td className="dp-td text-xs">{d.organizationId?.name}</td>
                    <td className="dp-td text-xs">{d.supplierId?.companyName}</td>
                    <td className="dp-td text-xs font-bold text-rose-600">{formatLitres(d.claimedShortageLitres)}</td>
                    <td className="dp-td">
                      <StatusBadge status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Audit Log Stream */}
      <div className="dp-card p-5">
        <h2 className="text-base font-bold text-navy-900 mb-4">System Audit Log</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="dp-th">Time</th>
                <th className="dp-th">Action</th>
                <th className="dp-th">Actor</th>
                <th className="dp-th">Summary</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((log) => (
                <tr key={log._id}>
                  <td className="dp-td text-xs whitespace-nowrap text-slate-500">{formatDateTime(log.createdAt)}</td>
                  <td className="dp-td font-mono text-[11px] font-semibold text-navy-800">{log.action}</td>
                  <td className="dp-td text-xs">{log.actorId?.name || 'System'}</td>
                  <td className="dp-td text-xs">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
