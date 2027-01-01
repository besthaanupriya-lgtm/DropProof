import React from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Droplets,
  ClipboardList,
  AlertTriangle,
  Database,
  Plus,
  ArrowRight,
  TrendingDown,
} from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader, StatCard } from '../../components/ui/StatCard';
import { Alert, Spinner, EmptyState } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatLitres, formatDate, formatPercent } from '../../utilities/format';

export default function ApartmentDashboard() {
  const { data, loading, error } = useApiQuery('/dashboard/apartment');

  if (loading) return <Spinner label="Loading apartment dashboard..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  const m = data?.metrics || {};
  const volumeChart = data?.volumeChart || [];
  const recentDeliveries = data?.recentDeliveries || [];
  const recentActivity = data?.recentActivity || [];

  return (
    <div>
      <PageHeader
        title="Apartment Dashboard"
        description="Track tanker deliveries, estimated received water, and open discrepancy claims."
        actions={
          <>
            <Link to="/apartment/tanks" className="dp-btn-secondary">
              <Database className="h-4 w-4" /> Manage Tanks
            </Link>
            <Link to="/apartment/orders" className="dp-btn-primary">
              <Plus className="h-4 w-4" /> New Water Order
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Declared"
          value={formatLitres(m.totalDeclaredLitres)}
          subtext={`${m.totalDeliveries || 0} total deliveries`}
          icon={Droplets}
          accent="navy"
        />
        <StatCard
          label="Estimated Received"
          value={formatLitres(m.totalEstimatedLitres)}
          subtext={`${m.measuredDeliveries || 0} measured deliveries`}
          icon={Database}
          accent="emerald"
        />
        <StatCard
          label="Est. Shortfall"
          value={formatLitres(m.totalShortageLitres)}
          subtext={`${m.discrepantCount || 0} flagged deliveries`}
          icon={TrendingDown}
          accent={m.discrepantCount > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          label="Open Disputes"
          value={m.openDisputes || 0}
          subtext={`${m.pendingOrders || 0} pending order(s)`}
          icon={AlertTriangle}
          accent={m.openDisputes > 0 ? 'amber' : 'sky'}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Volume Chart */}
        <div className="dp-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Declared vs Estimated Received</h2>
              <p className="text-xs text-slate-500">Manual depth-based estimates across recent deliveries (litres)</p>
            </div>
          </div>
          {volumeChart.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No measured deliveries yet"
              description="Once a delivery has before and after tank readings recorded, volume comparisons will appear here."
            />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#486581' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#486581' }} />
                  <Tooltip
                    formatter={(val) => formatLitres(val)}
                    contentStyle={{ borderRadius: 10, borderColor: '#cbd5e1', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="declared" name="Supplier Declared" fill="#0f2137" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="estimated" name="Estimated Received" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="dp-card p-5">
          <h2 className="text-base font-bold text-navy-900 mb-4">Recent Audit Trail</h2>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            <div className="space-y-3.5">
              {recentActivity.map((log) => (
                <div key={log._id} className="flex gap-3 text-xs border-l-2 border-emerald-500 pl-3 py-0.5">
                  <div className="min-w-0">
                    <p className="font-medium text-navy-800 leading-snug">{log.summary}</p>
                    <p className="text-slate-400 mt-0.5">{formatDate(log.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Deliveries Table */}
      <div className="dp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-navy-900">Recent Deliveries</h2>
          <Link to="/deliveries" className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {recentDeliveries.length === 0 ? (
          <EmptyState
            title="No deliveries yet"
            description="Create a water order to schedule your first verified tanker delivery."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="dp-th">Code</th>
                  <th className="dp-th">Supplier</th>
                  <th className="dp-th">Tank</th>
                  <th className="dp-th">Declared</th>
                  <th className="dp-th">Estimated</th>
                  <th className="dp-th">Variance</th>
                  <th className="dp-th">Status</th>
                  <th className="dp-th">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentDeliveries.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/70">
                    <td className="dp-td font-mono text-xs font-semibold">{d.deliveryCode}</td>
                    <td className="dp-td">{d.supplierId?.companyName || '—'}</td>
                    <td className="dp-td">{d.tankId?.name || '—'}</td>
                    <td className="dp-td font-semibold">{formatLitres(d.supplierDeclaredLitres)}</td>
                    <td className="dp-td font-semibold">{formatLitres(d.estimatedReceivedLitres)}</td>
                    <td
                      className={`dp-td font-semibold ${
                        d.measurementSummary?.isDiscrepant ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {d.measurementSummary?.discrepancyPercent !== null &&
                      d.measurementSummary?.discrepancyPercent !== undefined
                        ? formatPercent(d.measurementSummary.discrepancyPercent)
                        : 'Pending'}
                    </td>
                    <td className="dp-td">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="dp-td">
                      <Link
                        to={`/deliveries/${d._id}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
