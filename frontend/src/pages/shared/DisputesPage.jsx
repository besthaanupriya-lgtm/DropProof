import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, EmptyState, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatLitres, formatDate } from '../../utilities/format';

export default function DisputesPage() {
  const { data: disputes, loading, error } = useApiQuery('/disputes');

  if (loading) return <Spinner label="Loading disputes..." />;

  return (
    <div>
      <PageHeader
        title="Disputes & Resolution"
        description="Structured tracking for water delivery discrepancies, supplier responses, and outcomes."
      />

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      <div className="dp-card overflow-hidden">
        {!disputes?.length ? (
          <EmptyState
            icon={AlertTriangle}
            title="No disputes raised"
            description="When a delivery falls short of its declared volume, apartment admins can raise a dispute directly from the delivery page."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="dp-th">Dispute Code</th>
                  <th className="dp-th">Title</th>
                  <th className="dp-th">Parties</th>
                  <th className="dp-th">Claimed Shortfall</th>
                  <th className="dp-th">Resolution Ask</th>
                  <th className="dp-th">Status</th>
                  <th className="dp-th">Created</th>
                  <th className="dp-th">Action</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/70">
                    <td className="dp-td font-mono text-xs font-semibold">{d.disputeCode}</td>
                    <td className="dp-td font-medium max-w-xs truncate">{d.title}</td>
                    <td className="dp-td text-xs">
                      <p className="font-semibold text-navy-900">{d.organizationId?.name}</p>
                      <p className="text-slate-500">{d.supplierId?.companyName}</p>
                    </td>
                    <td className="dp-td font-bold text-rose-600">{formatLitres(d.claimedShortageLitres)}</td>
                    <td className="dp-td text-xs capitalize">{d.requestedResolution?.replace('_', ' ')}</td>
                    <td className="dp-td">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="dp-td text-xs text-slate-500">{formatDate(d.createdAt)}</td>
                    <td className="dp-td">
                      <Link
                        to={`/disputes/${d._id}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Open Thread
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
