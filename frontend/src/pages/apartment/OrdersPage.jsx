import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ClipboardList } from 'lucide-react';
import api from '../../services/api';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, EmptyState, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import {
  formatLitres,
  formatCurrency,
  formatDateTime,
  getErrorMessage,
} from '../../utilities/format';

export default function OrdersPage() {
  const { data: orders, loading, error, refetch } = useApiQuery('/orders');
  const { data: suppliers } = useApiQuery('/suppliers');
  const { data: tanks } = useApiQuery('/tanks');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    supplierId: '',
    tankId: '',
    orderedLitres: '12000',
    scheduledFor: new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 16),
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post('/orders', {
        ...form,
        orderedLitres: Number(form.orderedLitres),
        scheduledFor: new Date(form.scheduledFor).toISOString(),
      });
      setModalOpen(false);
      refetch();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (orderId) => {
    if (!window.confirm('Cancel this water order?')) return;
    try {
      await api.post(`/orders/${orderId}/cancel`);
      refetch();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  if (loading) return <Spinner label="Loading water orders..." />;

  return (
    <div>
      <PageHeader
        title="Water Orders"
        description="Schedule bulk tanker deliveries to your configured storage tanks."
        actions={
          <button
            onClick={() => {
              setFormError('');
              setForm((p) => ({
                ...p,
                supplierId: p.supplierId || suppliers?.[0]?._id || '',
                tankId: p.tankId || tanks?.[0]?._id || '',
              }));
              setModalOpen(true);
            }}
            className="dp-btn-primary"
          >
            <Plus className="h-4 w-4" /> Create Order
          </button>
        }
      />

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      <div className="dp-card overflow-hidden">
        {!orders?.length ? (
          <EmptyState
            icon={ClipboardList}
            title="No water orders placed yet"
            description="Create your first bulk water order by selecting a supplier and destination tank."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="dp-th">Order Code</th>
                  <th className="dp-th">Supplier</th>
                  <th className="dp-th">Tank</th>
                  <th className="dp-th">Ordered Qty</th>
                  <th className="dp-th">Est. Cost</th>
                  <th className="dp-th">Scheduled For</th>
                  <th className="dp-th">Status</th>
                  <th className="dp-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/70">
                    <td className="dp-td font-mono text-xs font-semibold">{order.orderCode}</td>
                    <td className="dp-td">{order.supplierId?.companyName || '—'}</td>
                    <td className="dp-td">{order.tankId?.name || '—'}</td>
                    <td className="dp-td font-semibold">{formatLitres(order.orderedLitres)}</td>
                    <td className="dp-td">{formatCurrency(order.estimatedAmount)}</td>
                    <td className="dp-td text-xs">{formatDateTime(order.scheduledFor)}</td>
                    <td className="dp-td">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="dp-td">
                      <div className="flex items-center gap-3">
                        {order.deliveryId?._id && (
                          <Link
                            to={`/deliveries/${order.deliveryId._id}`}
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            Track Delivery
                          </Link>
                        )}
                        {['pending', 'accepted'].includes(order.status) && (
                          <button
                            onClick={() => handleCancel(order._id)}
                            className="text-xs font-semibold text-rose-600 hover:underline"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Water Order"
        subtitle="Request a verified tanker delivery for your community"
      >
        {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
        {!tanks?.length ? (
          <Alert type="warning">
            Please <Link to="/apartment/tanks" className="underline font-semibold">configure at least one tank</Link> before placing an order.
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="dp-label">Select Supplier</label>
              <select
                required
                className="dp-input"
                value={form.supplierId}
                onChange={(e) => setForm((p) => ({ ...p, supplierId: e.target.value }))}
              >
                <option value="">Choose supplier...</option>
                {suppliers?.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.companyName} ({formatCurrency(s.ratePerThousandLitres)}/1000 L)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="dp-label">Destination Tank</label>
              <select
                required
                className="dp-input"
                value={form.tankId}
                onChange={(e) => setForm((p) => ({ ...p, tankId: e.target.value }))}
              >
                <option value="">Choose tank...</option>
                {tanks?.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.shape}, {formatLitres(t.capacityLitres)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="dp-label">Ordered Litres</label>
                <input
                  type="number"
                  min="500"
                  step="100"
                  required
                  className="dp-input"
                  value={form.orderedLitres}
                  onChange={(e) => setForm((p) => ({ ...p, orderedLitres: e.target.value }))}
                />
              </div>
              <div>
                <label className="dp-label">Scheduled Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  className="dp-input"
                  value={form.scheduledFor}
                  onChange={(e) => setForm((p) => ({ ...p, scheduledFor: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="dp-label">Gate / Delivery Notes</label>
              <textarea
                rows={2}
                className="dp-input"
                placeholder="Gate number, preferred contact person, hose length needed..."
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="dp-btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="dp-btn-primary">
                {saving ? 'Placing Order...' : 'Place Water Order'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
