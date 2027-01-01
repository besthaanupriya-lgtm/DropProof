import React, { useState } from 'react';
import { Truck, Plus, Trash2, Phone } from 'lucide-react';
import api from '../../services/api';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, EmptyState, Spinner } from '../../components/ui/Feedback';
import Modal from '../../components/ui/Modal';
import { formatLitres, getErrorMessage } from '../../utilities/format';

const EMPTY = {
  registrationNumber: '',
  capacityLitres: '12000',
  vehicleType: 'jumbo_tanker',
  driverName: '',
  driverPhone: '',
};

export default function VehiclesPage() {
  const { data: vehicles, loading, error, refetch } = useApiQuery('/vehicles');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post('/vehicles', {
        ...form,
        capacityLitres: Number(form.capacityLitres),
      });
      setModalOpen(false);
      setForm(EMPTY);
      refetch();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, reg) => {
    if (!window.confirm(`Remove vehicle ${reg}?`)) return;
    try {
      await api.delete(`/vehicles/${id}`);
      refetch();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  if (loading) return <Spinner label="Loading fleet vehicles..." />;

  return (
    <div>
      <PageHeader
        title="Fleet & Drivers"
        description="Manage tanker vehicles and assigned drivers for order dispatches."
        actions={
          <button onClick={() => { setFormError(''); setModalOpen(true); }} className="dp-btn-primary">
            <Plus className="h-4 w-4" /> Add Vehicle
          </button>
        }
      />

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {!vehicles?.length ? (
        <div className="dp-card">
          <EmptyState
            icon={Truck}
            title="No tanker vehicles registered"
            description="Add your tankers and driver contact info to start accepting apartment water orders."
            action={
              <button onClick={() => setModalOpen(true)} className="dp-btn-primary">
                <Plus className="h-4 w-4" /> Add First Vehicle
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {vehicles.map((v) => (
            <div key={v._id} className="dp-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-block rounded bg-navy-900 px-2.5 py-1 text-xs font-mono font-bold text-white">
                    {v.registrationNumber}
                  </span>
                  <p className="text-xs uppercase tracking-wider text-slate-500 mt-2 font-semibold">
                    {v.vehicleType?.replace('_', ' ')}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(v._id, v.registrationNumber)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold text-navy-900">{v.driverName}</p>
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {v.driverPhone}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-500">Capacity</p>
                  <p className="font-bold text-emerald-700">{formatLitres(v.capacityLitres)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Tanker Vehicle"
      >
        {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="dp-label">Registration Number</label>
              <input
                required
                className="dp-input uppercase"
                placeholder="KA-01-MJ-4821"
                value={form.registrationNumber}
                onChange={(e) => setForm((p) => ({ ...p, registrationNumber: e.target.value }))}
              />
            </div>
            <div>
              <label className="dp-label">Capacity (Litres)</label>
              <input
                type="number"
                min="500"
                required
                className="dp-input"
                value={form.capacityLitres}
                onChange={(e) => setForm((p) => ({ ...p, capacityLitres: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="dp-label">Vehicle Type</label>
            <select
              className="dp-input"
              value={form.vehicleType}
              onChange={(e) => setForm((p) => ({ ...p, vehicleType: e.target.value }))}
            >
              <option value="mini_tanker">Mini Tanker (3,000–5,000 L)</option>
              <option value="standard_tanker">Standard Tanker (6,000–8,000 L)</option>
              <option value="jumbo_tanker">Jumbo Tanker (12,000+ L)</option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="dp-label">Driver Name</label>
              <input
                required
                className="dp-input"
                value={form.driverName}
                onChange={(e) => setForm((p) => ({ ...p, driverName: e.target.value }))}
              />
            </div>
            <div>
              <label className="dp-label">Driver Phone</label>
              <input
                required
                className="dp-input"
                value={form.driverPhone}
                onChange={(e) => setForm((p) => ({ ...p, driverPhone: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="dp-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="dp-btn-primary">
              {saving ? 'Saving...' : 'Add Vehicle'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
