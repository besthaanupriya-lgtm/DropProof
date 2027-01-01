import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageCheck, Filter } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, EmptyState, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatLitres, formatDate, formatPercent } from '../../utilities/format';

export default function DeliveriesPage() {
  const [filterMode, setFilterMode] = useState('all');
  const queryUrl =
    filterMode === 'discrepant'
      ? '/deliveries?discrepant=true'
      : filterMode === 'all'
      ? '/deliveries'
      : `/deliveries?status=${filterMode}`;

  const { data: deliveries, loading, error } = useApiQuery(queryUrl, { deps: [filterMode] });

  return (
    <div>
      <PageHeader
        title="Delivery History"
        description="Inspect arrival OTP verification, manual tank depth readings, and discrepancy calculations."
        actions={
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
              className="text-xs font-semibold text-navy-800 bg-transparent focus:outline-none"
            >
              <option value="all">All Deliveries</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="disputed">Disputed</option>
              <option value="discrepant">Flagged Shortfalls Only</option>
            </select>
          </div>
        }
      />

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      <div className="dp-card overflow-hidden">
        {loading ? (
          <Spinner label="Loading deliveries..." />
        ) : !deliveries?.length ? (
          <EmptyState
            icon={PackageCheck}
            title="No deliveries match this filter"
            description="Scheduled deliveries appear here after a supplier accepts a water order."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="dp-th">Delivery</th>
                  <th className="dp-th">Community / Supplier</th>
                  <th className="dp-th">Tanker</th>
                  <th className="dp-th">Declared</th>
                  <th className="dp-th">Estimated</th>
                  <th className="dp-th">Accepted</th>
                  <th className="dp-th">Discrepancy</th>
                  <th className="dp-th">Status</th>
                  <th className="dp-th">Date</th>
                  <th className="dp-th">Action</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/70">
                    <td className="dp-td font-mono text-xs font-semibold">{d.deliveryCode}</td>
                    <td className="dp-td text-xs">
                      <p className="font-semibold text-navy-900">{d.organizationId?.name || '—'}</p>
                      <p className="text-slate-500">{d.supplierId?.companyName || '—'}</p>
                    </td>
                    <td className="dp-td text-xs">
                      <p className="font-mono font-semibold">{d.vehicleRegistration || '—'}</p>
                      <p className="text-slate-500">{d.driverName}</p>
                    </td>
                    <td className="dp-td font-semibold">{formatLitres(d.supplierDeclaredLitres)}</td>
                    <td className="dp-td font-semibold">{formatLitres(d.estimatedReceivedLitres)}</td>
                    <td className="dp-td">{formatLitres(d.acceptedLitres)}</td>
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
                    <td className="dp-td text-xs text-slate-500">{formatDate(d.createdAt)}</td>
                    <td className="dp-td">
                      <Link
                        to={`/deliveries/${d._id}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Manage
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
