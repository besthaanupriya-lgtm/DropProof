import React, { useState } from 'react';
import { Database, Plus, Trash2, Calculator } from 'lucide-react';
import api from '../../services/api';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, EmptyState, Spinner } from '../../components/ui/Feedback';
import Modal from '../../components/ui/Modal';
import { formatLitres, getErrorMessage } from '../../utilities/format';

const EMPTY_FORM = {
  name: '',
  location: '',
  shape: 'rectangular',
  lengthMeters: '',
  widthMeters: '',
  radiusMeters: '',
  maxHeightMeters: '',
  tolerancePercent: 5,
  notes: '',
};

export default function TanksPage() {
  const { data: tanks, loading, error, refetch } = useApiQuery('/tanks');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const previewCapacity = (() => {
    const h = Number(form.maxHeightMeters);
    if (!h || h <= 0) return null;
    if (form.shape === 'rectangular') {
      const l = Number(form.lengthMeters);
      const w = Number(form.widthMeters);
      if (l > 0 && w > 0) return Math.round(l * w * h * 1000);
    } else {
      const r = Number(form.radiusMeters);
      if (r > 0) return Math.round(Math.PI * r * r * h * 1000);
    }
    return null;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        location: form.location,
        shape: form.shape,
        maxHeightMeters: Number(form.maxHeightMeters),
        tolerancePercent: Number(form.tolerancePercent) || 5,
        notes: form.notes,
        ...(form.shape === 'rectangular'
          ? { lengthMeters: Number(form.lengthMeters), widthMeters: Number(form.widthMeters) }
          : { radiusMeters: Number(form.radiusMeters) }),
      };
      await api.post('/tanks', payload);
      setModalOpen(false);
      setForm(EMPTY_FORM);
      refetch();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Remove tank "${name}" from active configuration?`)) return;
    try {
      await api.delete(`/tanks/${id}`);
      refetch();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  if (loading) return <Spinner label="Loading tanks..." />;

  return (
    <div>
      <PageHeader
        title="Storage Tanks"
        description="Configure rectangular sumps and vertical cylindrical tanks for automatic volume estimation."
        actions={
          <button onClick={() => { setFormError(''); setModalOpen(true); }} className="dp-btn-primary">
            <Plus className="h-4 w-4" /> Add Tank
          </button>
        }
      />

      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {!tanks?.length ? (
        <div className="dp-card">
          <EmptyState
            icon={Database}
            title="No tanks configured yet"
            description="Add your apartment's sump or overhead tank dimensions so DropProof can estimate received water automatically."
            action={
              <button onClick={() => setModalOpen(true)} className="dp-btn-primary">
                <Plus className="h-4 w-4" /> Configure First Tank
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {tanks.map((tank) => (
            <div key={tank._id} className="dp-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full bg-navy-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-navy-700">
                      {tank.shape}
                    </span>
                    <h3 className="text-lg font-bold text-navy-900 mt-2">{tank.name}</h3>
                    <p className="text-xs text-slate-500">{tank.location || 'Location not specified'}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(tank._id, tank.name)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                    title="Remove tank"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-slate-500">Capacity</p>
                    <p className="font-bold text-navy-900 text-sm">{formatLitres(tank.capacityLitres)}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-slate-500">Tolerance</p>
                    <p className="font-bold text-emerald-700 text-sm">±{tank.tolerancePercent}%</p>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-slate-100 bg-white p-2.5 text-xs font-mono text-navy-700 flex items-center gap-2">
                  <Calculator className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  {tank.shape === 'rectangular'
                    ? `${tank.lengthMeters}m × ${tank.widthMeters}m × Δh × 1000 (H: ${tank.maxHeightMeters}m)`
                    : `π × ${tank.radiusMeters}m² × Δh × 1000 (H: ${tank.maxHeightMeters}m)`}
                </div>
              </div>

              {tank.notes && <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5">{tank.notes}</p>}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Configure Storage Tank"
        subtitle="Enter internal dimensions in meters for accurate estimation"
      >
        {formError && <Alert type="error" className="mb-4">{formError}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="dp-label">Tank Name</label>
              <input
                required
                className="dp-input"
                placeholder="e.g., Block A Sump"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="dp-label">Location</label>
              <input
                className="dp-input"
                placeholder="Basement Level 1"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="dp-label">Tank Shape</label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100">
              {['rectangular', 'cylindrical'].map((shape) => (
                <button
                  key={shape}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, shape }))}
                  className={`rounded-md py-2 text-xs font-semibold capitalize transition ${
                    form.shape === shape ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {shape}
                </button>
              ))}
            </div>
          </div>

          {form.shape === 'rectangular' ? (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="dp-label">Length (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  required
                  className="dp-input"
                  value={form.lengthMeters}
                  onChange={(e) => setForm((p) => ({ ...p, lengthMeters: e.target.value }))}
                />
              </div>
              <div>
                <label className="dp-label">Width (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  required
                  className="dp-input"
                  value={form.widthMeters}
                  onChange={(e) => setForm((p) => ({ ...p, widthMeters: e.target.value }))}
                />
              </div>
              <div>
                <label className="dp-label">Max Height (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.2"
                  required
                  className="dp-input"
                  value={form.maxHeightMeters}
                  onChange={(e) => setForm((p) => ({ ...p, maxHeightMeters: e.target.value }))}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="dp-label">Radius (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  required
                  className="dp-input"
                  value={form.radiusMeters}
                  onChange={(e) => setForm((p) => ({ ...p, radiusMeters: e.target.value }))}
                />
              </div>
              <div>
                <label className="dp-label">Max Height (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.2"
                  required
                  className="dp-input"
                  value={form.maxHeightMeters}
                  onChange={(e) => setForm((p) => ({ ...p, maxHeightMeters: e.target.value }))}
                />
              </div>
            </div>
          )}

          {previewCapacity && (
            <Alert type="info">
              Estimated full capacity: <strong>{formatLitres(previewCapacity)}</strong>
            </Alert>
          )}

          <div>
            <label className="dp-label">Discrepancy Tolerance (%)</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="25"
              className="dp-input"
              value={form.tolerancePercent}
              onChange={(e) => setForm((p) => ({ ...p, tolerancePercent: e.target.value }))}
            />
          </div>

          <div>
            <label className="dp-label">Measurement Notes</label>
            <textarea
              rows={2}
              className="dp-input"
              placeholder="e.g., Dipstick reading taken from center hatch"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="dp-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="dp-btn-primary">
              {saving ? 'Saving...' : 'Save Tank'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
