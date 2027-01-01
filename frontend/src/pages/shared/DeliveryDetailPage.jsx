import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  KeyRound,
  Ruler,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Truck,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import QuantityComparisonCard from '../../components/QuantityComparisonCard';
import TankGaugePreview from '../../components/TankGaugePreview';
import EvidenceImage from '../../components/EvidenceImage';
import { formatLitres, formatDateTime, getErrorMessage } from '../../utilities/format';

export default function DeliveryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApiQuery(`/deliveries/${id}`, { deps: [id] });

  const [notice, setNotice] = useState(null);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [beforeForm, setBeforeForm] = useState({ depthMeters: '', readingMethod: 'dipstick', notes: '' });
  const [afterForm, setAfterForm] = useState({ depthMeters: '', readingMethod: 'dipstick', notes: '' });
  const [acceptedInput, setAcceptedInput] = useState('');
  const [uploadForm, setUploadForm] = useState({ category: 'after_reading', caption: '', files: [] });
  const [busy, setBusy] = useState('');

  const [disputeModal, setDisputeModal] = useState(false);
  const [disputeForm, setDisputeForm] = useState({
    category: 'short_delivery',
    title: '',
    description: '',
    requestedResolution: 'credit_note',
  });

  if (loading) return <Spinner label="Loading delivery record..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  const delivery = data?.delivery;
  const readings = data?.readings || [];
  const evidence = data?.evidence || [];
  const beforeReading = readings.find((r) => r.stage === 'before');
  const afterReading = readings.find((r) => r.stage === 'after');
  const canMeasure = ['apartment_admin', 'admin'].includes(user?.role);

  const runAction = async (key, fn, successMsg) => {
    setBusy(key);
    setNotice(null);
    try {
      const res = await fn();
      if (successMsg) setNotice({ type: 'success', text: typeof successMsg === 'function' ? successMsg(res) : successMsg });
      await refetch();
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  const handleGenerateOtp = () =>
    runAction(
      'genOtp',
      async () => {
        const res = await api.post(`/deliveries/${id}/otp/generate`);
        setGeneratedOtp(res.data.data.otp);
        return res.data.data.otp;
      },
      (otp) => `Generated arrival OTP: ${otp}. Share this with the driver on arrival.`
    );

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    runAction('verifyOtp', () => api.post(`/deliveries/${id}/otp/verify`, { otp: otpInput }), 'Arrival OTP verified successfully!');
  };

  const handleBeforeReading = (e) => {
    e.preventDefault();
    runAction(
      'before',
      () =>
        api.post(`/deliveries/${id}/readings/before`, {
          depthMeters: Number(beforeForm.depthMeters),
          readingMethod: beforeForm.readingMethod,
          notes: beforeForm.notes,
        }),
      'Before-delivery reading saved.'
    );
  };

  const handleAfterReading = (e) => {
    e.preventDefault();
    runAction(
      'after',
      () =>
        api.post(`/deliveries/${id}/readings/after`, {
          depthMeters: Number(afterForm.depthMeters),
          readingMethod: afterForm.readingMethod,
          notes: afterForm.notes,
        }),
      (res) => res.data.message
    );
  };

  const handleComplete = (e) => {
    e.preventDefault();
    runAction(
      'complete',
      () =>
        api.post(`/deliveries/${id}/complete`, {
          acceptedLitres: Number(acceptedInput || delivery.estimatedReceivedLitres || 0),
        }),
      'Delivery finalized and accepted quantity recorded.'
    );
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.files.length) return;
    const fd = new FormData();
    fd.append('category', uploadForm.category);
    fd.append('caption', uploadForm.caption);
    for (const file of uploadForm.files) {
      fd.append('images', file);
    }
    await runAction(
      'upload',
      async () => {
        await api.post(`/deliveries/${id}/evidence`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setUploadForm({ category: 'after_reading', caption: '', files: [] });
      },
      'Evidence photo(s) uploaded securely.'
    );
  };

  const handleCreateDispute = async (e) => {
    e.preventDefault();
    setBusy('dispute');
    setNotice(null);
    try {
      const res = await api.post('/disputes', {
        deliveryId: id,
        ...disputeForm,
      });
      setDisputeModal(false);
      navigate(`/disputes/${res.data.data._id}`);
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <Link to="/deliveries" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 mb-3">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Deliveries
      </Link>

      <PageHeader
        title={
          <span className="inline-flex items-center gap-3 flex-wrap">
            <span>{delivery.deliveryCode}</span>
            <StatusBadge status={delivery.status} />
          </span>
        }
        description={`${delivery.organizationId?.name} · Supplier: ${delivery.supplierId?.companyName} · Tank: ${delivery.tankId?.name}`}
        actions={
          canMeasure &&
          delivery.estimatedReceivedLitres !== null &&
          delivery.status !== 'disputed' && (
            <button
              onClick={() => {
                setDisputeForm((p) => ({
                  ...p,
                  title: `Shortfall of ${formatLitres(delivery.measurementSummary?.shortageLitres || 0)} on ${delivery.deliveryCode}`,
                  description: `Estimated volume from depth readings (${beforeReading?.depthMeters}m → ${afterReading?.depthMeters}m) is ${formatLitres(delivery.estimatedReceivedLitres)} vs ${formatLitres(delivery.supplierDeclaredLitres)} supplier declared.`,
                }));
                setDisputeModal(true);
              }}
              className="dp-btn-danger"
            >
              <AlertTriangle className="h-4 w-4" /> Raise Dispute
            </button>
          )
        }
      />

      {notice && (
        <Alert type={notice.type} className="mb-5">
          {notice.text}
        </Alert>
      )}

      {/* Top Row: Comparison + Vehicle/OTP */}
      <div className="grid lg:grid-cols-5 gap-6 mb-6">
        <div className="lg:col-span-3 space-y-6">
          <QuantityComparisonCard
            orderedLitres={delivery.orderedLitres}
            supplierDeclaredLitres={delivery.supplierDeclaredLitres}
            estimatedReceivedLitres={delivery.estimatedReceivedLitres}
            acceptedLitres={delivery.acceptedLitres}
            measurementSummary={delivery.measurementSummary}
          />
          <TankGaugePreview
            tank={delivery.tankId}
            beforeDepth={beforeReading?.depthMeters}
            afterDepth={afterReading?.depthMeters}
          />
        </div>

        <div className="lg:col-span-2 space-y-6">
          {/* Vehicle & Driver Card */}
          <div className="dp-card p-5">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2 mb-3">
              <Truck className="h-4 w-4 text-emerald-600" /> Assigned Tanker & Driver
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Registration</span>
                <span className="font-mono font-bold text-navy-900">{delivery.vehicleRegistration || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Driver</span>
                <span className="font-semibold text-navy-900">{delivery.driverName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Contact</span>
                <span className="inline-flex items-center gap-1 text-navy-800">
                  <Phone className="h-3.5 w-3.5" /> {delivery.driverPhone || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order Code</span>
                <span className="font-mono text-xs">{delivery.orderId?.orderCode || '—'}</span>
              </div>
            </div>
          </div>

          {/* OTP Verification Card */}
          <div className="dp-card p-5">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2 mb-3">
              <KeyRound className="h-4 w-4 text-emerald-600" /> Arrival OTP Verification
            </h3>
            {delivery.otpVerified ? (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-3">
                <ShieldCheck className="h-6 w-6 text-emerald-600 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-emerald-900">Arrival Verified</p>
                  <p className="text-emerald-700">{formatDateTime(delivery.otpVerifiedAt)}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {canMeasure && (
                  <div className="space-y-2">
                    <button
                      onClick={handleGenerateOtp}
                      disabled={busy === 'genOtp'}
                      className="dp-btn-navy w-full text-xs"
                    >
                      {busy === 'genOtp' ? 'Generating...' : 'Generate Fresh 6-Digit OTP'}
                    </button>
                    {generatedOtp && (
                      <div className="rounded-lg bg-navy-900 text-white p-3 text-center">
                        <p className="text-[10px] uppercase tracking-widest text-emerald-300">Share with Driver</p>
                        <p className="text-2xl font-mono font-bold tracking-[0.25em] mt-1">{generatedOtp}</p>
                      </div>
                    )}
                  </div>
                )}

                <form onSubmit={handleVerifyOtp} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    pattern="\d{6}"
                    required
                    className="dp-input font-mono tracking-widest text-center"
                    placeholder="6-digit OTP"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  />
                  <button type="submit" disabled={busy === 'verifyOtp'} className="dp-btn-primary shrink-0">
                    Verify
                  </button>
                </form>
                <p className="text-[11px] text-slate-500">
                  OTPs are stored hashed with bcrypt and expire after 60 minutes.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tank Depth Readings & Final Acceptance */}
      {canMeasure && (
        <div className="grid md:grid-cols-3 gap-5 mb-6">
          <form onSubmit={handleBeforeReading} className="dp-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                <Ruler className="h-4 w-4 text-navy-700" /> 1. Before Reading
              </h3>
              {beforeReading && <StatusBadge status="completed" label="Saved" />}
            </div>
            <div>
              <label className="dp-label">Depth (meters)</label>
              <input
                type="number"
                step="0.001"
                min="0"
                max={delivery.tankId?.maxHeightMeters || 30}
                required
                className="dp-input"
                placeholder={beforeReading ? String(beforeReading.depthMeters) : 'e.g., 0.80'}
                value={beforeForm.depthMeters}
                onChange={(e) => setBeforeForm((p) => ({ ...p, depthMeters: e.target.value }))}
              />
            </div>
            <div>
              <label className="dp-label">Method</label>
              <select
                className="dp-input"
                value={beforeForm.readingMethod}
                onChange={(e) => setBeforeForm((p) => ({ ...p, readingMethod: e.target.value }))}
              >
                <option value="dipstick">Dipstick</option>
                <option value="gauge_scale">Tank Gauge Scale</option>
                <option value="float_marker">Float Marker</option>
                <option value="ultrasonic_manual">Handheld Ultrasonic</option>
              </select>
            </div>
            <button type="submit" disabled={busy === 'before'} className="dp-btn-navy w-full">
              {busy === 'before' ? 'Saving...' : 'Save Before Reading'}
            </button>
            {beforeReading && (
              <p className="text-xs text-slate-500">
                Recorded: <strong>{beforeReading.depthMeters} m</strong> ({formatLitres(beforeReading.estimatedLevelLitres)})
              </p>
            )}
          </form>

          <form onSubmit={handleAfterReading} className="dp-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                <Ruler className="h-4 w-4 text-emerald-600" /> 2. After Reading
              </h3>
              {afterReading && <StatusBadge status="completed" label="Saved" />}
            </div>
            <div>
              <label className="dp-label">Depth (meters)</label>
              <input
                type="number"
                step="0.001"
                min="0"
                max={delivery.tankId?.maxHeightMeters || 30}
                required
                className="dp-input"
                placeholder={afterReading ? String(afterReading.depthMeters) : 'e.g., 1.40'}
                value={afterForm.depthMeters}
                onChange={(e) => setAfterForm((p) => ({ ...p, depthMeters: e.target.value }))}
              />
            </div>
            <div>
              <label className="dp-label">Method</label>
              <select
                className="dp-input"
                value={afterForm.readingMethod}
                onChange={(e) => setAfterForm((p) => ({ ...p, readingMethod: e.target.value }))}
              >
                <option value="dipstick">Dipstick</option>
                <option value="gauge_scale">Tank Gauge Scale</option>
                <option value="float_marker">Float Marker</option>
                <option value="ultrasonic_manual">Handheld Ultrasonic</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={busy === 'after' || !beforeReading}
              className="dp-btn-primary w-full"
            >
              {busy === 'after' ? 'Calculating...' : 'Save & Calculate Volume'}
            </button>
            {afterReading && (
              <p className="text-xs text-slate-500">
                Recorded: <strong>{afterReading.depthMeters} m</strong> ({formatLitres(afterReading.estimatedLevelLitres)})
              </p>
            )}
          </form>

          <form onSubmit={handleComplete} className="dp-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> 3. Accept Quantity
              </h3>
              {delivery.acceptedLitres !== null && delivery.acceptedLitres !== undefined && (
                <StatusBadge status="completed" label="Finalized" />
              )}
            </div>
            <div>
              <label className="dp-label">Customer Accepted (Litres)</label>
              <input
                type="number"
                min="0"
                required
                className="dp-input"
                placeholder={
                  delivery.estimatedReceivedLitres !== null
                    ? String(Math.round(delivery.estimatedReceivedLitres))
                    : 'Record readings first'
                }
                value={acceptedInput}
                onChange={(e) => setAcceptedInput(e.target.value)}
              />
            </div>
            <p className="text-xs text-slate-500">
              Confirm the quantity your community agrees to acknowledge for billing purposes.
            </p>
            <button
              type="submit"
              disabled={busy === 'complete' || delivery.estimatedReceivedLitres === null}
              className="dp-btn-navy w-full"
            >
              {busy === 'complete' ? 'Finalizing...' : 'Finalize Delivery'}
            </button>
          </form>
        </div>
      )}

      {/* Evidence Gallery + Upload */}
      <div className="dp-card p-5">
        <h3 className="text-base font-bold text-navy-900 mb-4">Photographic Evidence</h3>

        <form onSubmit={handleUpload} className="grid sm:grid-cols-4 gap-3 mb-5 pb-5 border-b border-slate-100">
          <select
            className="dp-input"
            value={uploadForm.category}
            onChange={(e) => setUploadForm((p) => ({ ...p, category: e.target.value }))}
          >
            <option value="before_reading">Before Reading</option>
            <option value="after_reading">After Reading</option>
            <option value="tanker_plate">Tanker Number Plate</option>
            <option value="delivery_slip">Delivery Slip</option>
            <option value="dispute_proof">Dispute Proof</option>
          </select>
          <input
            type="text"
            className="dp-input"
            placeholder="Short caption (optional)"
            value={uploadForm.caption}
            onChange={(e) => setUploadForm((p) => ({ ...p, caption: e.target.value }))}
          />
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="dp-input py-1.5 text-xs"
            onChange={(e) => setUploadForm((p) => ({ ...p, files: Array.from(e.target.files || []) }))}
          />
          <button
            type="submit"
            disabled={busy === 'upload' || !uploadForm.files.length}
            className="dp-btn-primary"
          >
            <Upload className="h-4 w-4" /> {busy === 'upload' ? 'Uploading...' : 'Upload'}
          </button>
        </form>

        {!evidence.length ? (
          <p className="text-sm text-slate-500 text-center py-6">
            No evidence images uploaded yet. Attach dipstick photos, tanker plates, or signed slips (JPEG/PNG/WEBP, max 5 MB).
          </p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {evidence.map((item) => (
              <div key={item._id} className="rounded-xl border border-slate-200 p-2 bg-slate-50">
                <EvidenceImage evidenceId={item._id} alt={item.caption || item.originalName} className="h-36 w-full" />
                <div className="mt-2 px-1">
                  <p className="text-[11px] font-bold text-navy-900 capitalize">{item.category.replace('_', ' ')}</p>
                  {item.caption && <p className="text-[11px] text-slate-500 truncate">{item.caption}</p>}
                  <p className="text-[10px] text-slate-400 mt-0.5">{item.uploadedBy?.name}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Dispute Modal */}
      <Modal
        open={disputeModal}
        onClose={() => setDisputeModal(false)}
        title="Raise Discrepancy Dispute"
        subtitle="Create a formal, evidence-backed claim shared with the supplier"
      >
        <form onSubmit={handleCreateDispute} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="dp-label">Category</label>
              <select
                className="dp-input"
                value={disputeForm.category}
                onChange={(e) => setDisputeForm((p) => ({ ...p, category: e.target.value }))}
              >
                <option value="short_delivery">Short Delivery</option>
                <option value="measurement_mismatch">Measurement Mismatch</option>
                <option value="quality_issue">Water Quality Issue</option>
                <option value="late_delivery">Late Delivery</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="dp-label">Requested Resolution</label>
              <select
                className="dp-input"
                value={disputeForm.requestedResolution}
                onChange={(e) => setDisputeForm((p) => ({ ...p, requestedResolution: e.target.value }))}
              >
                <option value="credit_note">Credit Note</option>
                <option value="partial_refund">Partial Refund</option>
                <option value="top_up_delivery">Top-Up Delivery</option>
                <option value="record_correction">Record Correction</option>
              </select>
            </div>
          </div>

          <div>
            <label className="dp-label">Dispute Title</label>
            <input
              required
              className="dp-input"
              value={disputeForm.title}
              onChange={(e) => setDisputeForm((p) => ({ ...p, title: e.target.value }))}
            />
          </div>

          <div>
            <label className="dp-label">Detailed Description</label>
            <textarea
              required
              rows={4}
              className="dp-input"
              value={disputeForm.description}
              onChange={(e) => setDisputeForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDisputeModal(false)} className="dp-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy === 'dispute'} className="dp-btn-danger">
              {busy === 'dispute' ? 'Submitting...' : 'Submit Dispute'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
