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
import { Truck, ClipboardList, AlertTriangle, PackageCheck, ArrowRight } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader, StatCard } from '../../components/ui/StatCard';
import { Alert, EmptyState, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatLitres, formatDateTime, formatPercent } from '../../utilities/format';

export default function SupplierDashboard() {
  const { data, loading, error } = useApiQuery('/dashboard/supplier');

  if (loading) return <Spinner label="Loading supplier dashboard..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  const m = data?.metrics || {};
  const volumeChart = data?.volumeChart || [];
  const pendingOrders = data?.pendingOrders || [];

  return (
    <div>
      <PageHeader
        title="Supplier Dashboard"
        description="Manage incoming apartment water orders, fleet vehicles, and verification transparency."
        actions={
          <>
            <Link to="/supplier/vehicles" className="dp-btn-secondary">
              <Truck className="h-4 w-4" /> Manage Fleet
            </Link>
            <Link to="/supplier/orders" className="dp-btn-primary">
              <ClipboardList className="h-4 w-4" /> Order Requests
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Pending Orders"
          value={m.pendingOrders || 0}
          subtext={`${m.acceptedOrders || 0} active scheduled`}
          icon={ClipboardList}
          accent="amber"
        />
        <StatCard
          label="Total Declared"
          value={formatLitres(m.totalDeclaredLitres)}
          subtext={`${m.totalDeliveries || 0} deliveries logged`}
          icon={PackageCheck}
          accent="navy"
        />
        <StatCard
          label="Avg Discrepancy"
          value={formatPercent(m.avgDiscrepancyPercent || 0)}
          subtext={`${m.discrepantCount || 0} flagged deliveries`}
          icon={AlertTriangle}
          accent={m.avgDiscrepancyPercent > 5 ? 'rose' : 'emerald'}
        />
        <StatCard
          label="Active Vehicles"
          value={m.vehicleCount || 0}
          subtext={`${m.openDisputes || 0} open dispute(s)`}
          icon={Truck}
          accent="sky"
        />
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="dp-card p-5 lg:col-span-3">
          <h2 className="text-base font-bold text-navy-900 mb-1">Declared vs Estimated Delivered</h2>
          <p className="text-xs text-slate-500 mb-4">Recent customer-recorded depth estimates</p>
          {volumeChart.length === 0 ? (
            <EmptyState
              title="No measured deliveries yet"
              description="Comparison charts appear once deliveries are measured by apartments."
            />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#486581' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#486581' }} />
                  <Tooltip formatter={(val) => formatLitres(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="declared" name="Declared" fill="#0f2137" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="estimated" name="Estimated Received" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="dp-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy-900">Pending Requests</h2>
            <Link to="/supplier/orders" className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {pendingOrders.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No pending orders right now.</p>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((order) => (
                <div key={order._id} className="rounded-lg border border-slate-200 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-navy-800">{order.orderCode}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-sm font-bold text-navy-900 mt-1">{order.organizationId?.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatLitres(order.orderedLitres)} · {formatDateTime(order.scheduledFor)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
