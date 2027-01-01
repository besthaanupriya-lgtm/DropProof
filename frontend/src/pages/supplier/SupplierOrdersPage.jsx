import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, ClipboardList } from 'lucide-react';
import api from '../../services/api';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, EmptyState, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import { formatLitres, formatDateTime, getErrorMessage } from '../../utilities/format';

export default function SupplierOrdersPage() {
  const { data: orders, loading, error, refetch } = useApiQuery('/orders');
  const { data: vehicles } = useApiQuery('/vehicles');

  const [acceptTarget, setAcceptTarget] = useState(null);
  const [acceptForm, setAcceptForm] = useState({
    vehicleId: '',
    supplierDeclaredLitres: '',
    supplierNotes: '',
  });
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const openAccept = (order) => {
    setFormError('');
    setAcceptTarget(order);
    setAcceptForm({
      vehicleId: vehicles?.[0]?._id || '',
      supplierDeclaredLitres: String(order.orderedLitres),
      supplierNotes: '',
    });
  };

  const handleAccept = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post(`/orders/${acceptTarget._id}/accept`, {
        vehicleId: acceptForm.vehicleId,
        supplierDeclaredLitres: Number(acceptForm.supplierDeclaredLitres),
        supplierNotes: acceptForm.supplierNotes,
      });
      setAcceptTarget(null);
      refetch();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post(`/orders/${rejectTarget._id}/reject`, { reason: rejectReason });
      setRejectTarget(null);
      setRejectReason('');
      refetch();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading order requests..." />;

  return (
    <div>
      <PageHeader
        title="Order Requests"
        description="Accept orders by assigning a tanker vehicle and declaring the dispatched quantity."
      />

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      <div className="dp-card overflow-hidden">
        {!orders?.length ? (
          <EmptyState
            icon={ClipboardList}
            title="No order requests yet"
            description="Orders placed by apartment communities will appear here for acceptance."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="dp-th">Order Code</th>
                  <th className="dp-th">Community</th>
                  <th className="dp-th">Tank</th>
                  <th className="dp-th">Ordered Qty</th>
                  <th className="dp-th">Declared Qty</th>
                  <th className="dp-th">Scheduled</th>
                  <th className="dp-th">Status</th>
                  <th className="dp-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/70">
                    <td className="dp-td font-mono text-xs font-semibold">{order.orderCode}</td>
                    <td className="dp-td">{order.organizationId?.name || '—'}</td>
                    <td className="dp-td">{order.tankId?.name || '—'}</td>
                    <td className="dp-td font-semibold">{formatLitres(order.orderedLitres)}</td>
                    <td className="dp-td">{formatLitres(order.supplierDeclaredLitres)}</td>
                    <td className="dp-td text-xs">{formatDateTime(order.scheduledFor)}</td>
                    <td className="dp-td">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="dp-td">
                      {order.status === 'pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openAccept(order)}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" /> Accept
                          </button>
                          <button
                            onClick={() => { setFormError(''); setRejectTarget(order); }}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      ) : order.deliveryId?._id ? (
                        <Link
                          to={`/deliveries/${order.deliveryId._id}`}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          Open Delivery
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Accept Order Modal */}
      <Modal
        open={Boolean(acceptTarget)}
        onClose={() => setAcceptTarget(null)}
        title={`Accept Order ${acceptTarget?.orderCode || ''}`}
        subtitle="Assign a tanker vehicle and confirm your declared delivery volume"
      >
        {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
        {!vehicles?.length ? (
          <Alert type="warning">
            Please <Link to="/supplier/vehicles" className="underline font-semibold">add a tanker vehicle</Link> before accepting orders.
          </Alert>
        ) : (
          <form onSubmit={handleAccept} className="space-y-4">
            <div>
              <label className="dp-label">Assign Vehicle & Driver</label>
              <select
                required
                className="dp-input"
                value={acceptForm.vehicleId}
                onChange={(e) => setAcceptForm((p) => ({ ...p, vehicleId: e.target.value }))}
              >
                <option value="">Select tanker...</option>
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.registrationNumber} — {v.driverName} ({formatLitres(v.capacityLitres)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="dp-label">Supplier Declared Quantity (Litres)</label>
              <input
                type="number"
                required
                min="100"
                className="dp-input"
                value={acceptForm.supplierDeclaredLitres}
                onChange={(e) => setAcceptForm((p) => ({ ...p, supplierDeclaredLitres: e.target.value }))}
              />
            </div>

            <div>
              <label className="dp-label">Dispatch Notes</label>
              <textarea
                rows={2}
                className="dp-input"
                placeholder="ETA, compartment seal number, loading source..."
                value={acceptForm.supplierNotes}
                onChange={(e) => setAcceptForm((p) => ({ ...p, supplierNotes: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAcceptTarget(null)} className="dp-btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="dp-btn-primary">
                {saving ? 'Accepting...' : 'Confirm & Schedule Delivery'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reject Order Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Order ${rejectTarget?.orderCode || ''}`}
      >
        {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
        <form onSubmit={handleReject} className="space-y-4">
          <div>
            <label className="dp-label">Reason for Rejection</label>
            <textarea
              required
              rows={3}
              className="dp-input"
              placeholder="e.g., No tanker available in requested slot"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectTarget(null)} className="dp-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="dp-btn-danger">
              {saving ? 'Rejecting...' : 'Reject Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
