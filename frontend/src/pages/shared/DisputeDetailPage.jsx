import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useApiQuery } from '../../hooks/useApi';
import { PageHeader } from '../../components/ui/StatCard';
import { Alert, Spinner } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import EvidenceImage from '../../components/EvidenceImage';
import { formatLitres, formatDateTime, getErrorMessage } from '../../utilities/format';

export default function DisputeDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApiQuery(`/disputes/${id}`, { deps: [id] });

  const [notice, setNotice] = useState(null);
  const [responseForm, setResponseForm] = useState({
    proposedAction: 'offer_credit',
    offeredLitres: '',
    message: '',
  });
  const [resolveForm, setResolveForm] = useState({
    status: 'resolved',
    resolutionSummary: '',
    adjustedAcceptedLitres: '',
  });
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner label="Loading dispute..." />;
  if (error) return <Alert type="error">{error}</Alert>;

  const dispute = data?.dispute;
  const evidence = data?.evidence || [];
  const isClosed = ['resolved', 'rejected'].includes(dispute.status);

  const handleRespond = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.post(`/disputes/${id}/respond`, {
        proposedAction: responseForm.proposedAction,
        message: responseForm.message,
        ...(responseForm.offeredLitres ? { offeredLitres: Number(responseForm.offeredLitres) } : {}),
      });
      setResponseForm({ proposedAction: 'offer_credit', offeredLitres: '', message: '' });
      setNotice({ type: 'success', text: 'Your response has been posted.' });
      refetch();
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.patch(`/disputes/${id}/resolve`, {
        status: resolveForm.status,
        resolutionSummary: resolveForm.resolutionSummary,
        ...(resolveForm.adjustedAcceptedLitres !== ''
          ? { adjustedAcceptedLitres: Number(resolveForm.adjustedAcceptedLitres) }
          : {}),
      });
      setNotice({ type: 'success', text: `Dispute updated to ${resolveForm.status}.` });
      refetch();
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/disputes" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 mb-3">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Disputes
      </Link>

      <PageHeader
        title={
          <span className="inline-flex items-center gap-3 flex-wrap">
            <span>{dispute.disputeCode}</span>
            <StatusBadge status={dispute.status} />
          </span>
        }
        description={dispute.title}
        actions={
          dispute.deliveryId?._id && (
            <Link to={`/deliveries/${dispute.deliveryId._id}`} className="dp-btn-secondary">
              View Delivery {dispute.deliveryId.deliveryCode}
            </Link>
          )
        }
      />

      {notice && <Alert type={notice.type} className="mb-5">{notice.text}</Alert>}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Summary Card */}
          <div className="dp-card p-5 space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Declared</p>
                <p className="text-base font-bold text-navy-900 mt-0.5">{formatLitres(dispute.supplierDeclaredLitres)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase">Estimated</p>
                <p className="text-base font-bold text-navy-900 mt-0.5">{formatLitres(dispute.estimatedReceivedLitres)}</p>
              </div>
              <div className="rounded-lg bg-rose-50 p-3">
                <p className="text-[11px] font-semibold text-rose-600 uppercase">Claimed Shortfall</p>
                <p className="text-base font-bold text-rose-700 mt-0.5">{formatLitres(dispute.claimedShortageLitres)}</p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Claim Description</h3>
              <p className="text-sm text-navy-800 leading-relaxed">{dispute.description}</p>
              <p className="text-xs text-slate-400 mt-2">
                Raised by {dispute.raisedBy?.name} on {formatDateTime(dispute.createdAt)} · Requested:{' '}
                <strong className="capitalize">{dispute.requestedResolution?.replace('_', ' ')}</strong>
              </p>
            </div>
          </div>

          {/* Supplier Responses */}
          <div className="dp-card p-5">
            <h3 className="text-base font-bold text-navy-900 flex items-center gap-2 mb-4">
              <MessageSquare className="h-4 w-4 text-emerald-600" /> Supplier Responses
            </h3>

            {!dispute.supplierResponses?.length ? (
              <p className="text-sm text-slate-500 py-4">Awaiting supplier response.</p>
            ) : (
              <div className="space-y-3 mb-4">
                {dispute.supplierResponses.map((resp) => (
                  <div key={resp._id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <p className="text-xs font-bold text-navy-900">{resp.respondedBy?.name || 'Supplier'}</p>
                      <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold capitalize text-navy-700">
                        {resp.proposedAction?.replace('_', ' ')}
                        {resp.offeredLitres ? ` · ${formatLitres(resp.offeredLitres)}` : ''}
                      </span>
                    </div>
                    <p className="text-sm text-navy-800">{resp.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1.5">{formatDateTime(resp.respondedAt)}</p>
                  </div>
                ))}
              </div>
            )}

            {user?.role === 'supplier' && !isClosed && (
              <form onSubmit={handleRespond} className="pt-4 border-t border-slate-100 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="dp-label">Proposed Action</label>
                    <select
                      className="dp-input"
                      value={responseForm.proposedAction}
                      onChange={(e) => setResponseForm((p) => ({ ...p, proposedAction: e.target.value }))}
                    >
                      <option value="offer_credit">Offer Credit Note</option>
                      <option value="accept_claim">Accept Claim</option>
                      <option value="schedule_top_up">Schedule Top-Up</option>
                      <option value="contest_reading">Contest Reading</option>
                      <option value="request_recheck">Request Joint Recheck</option>
                    </select>
                  </div>
                  <div>
                    <label className="dp-label">Offered Litres (optional)</label>
                    <input
                      type="number"
                      min="0"
                      className="dp-input"
                      value={responseForm.offeredLitres}
                      onChange={(e) => setResponseForm((p) => ({ ...p, offeredLitres: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="dp-label">Response Message</label>
                  <textarea
                    required
                    rows={3}
                    className="dp-input"
                    placeholder="Share your trip log notes, compartment seal info, or settlement proposal..."
                    value={responseForm.message}
                    onChange={(e) => setResponseForm((p) => ({ ...p, message: e.target.value }))}
                  />
                </div>
                <button type="submit" disabled={busy} className="dp-btn-primary">
                  {busy ? 'Posting...' : 'Submit Supplier Response'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Resolution & Evidence */}
        <div className="space-y-6">
          {dispute.resolutionSummary && (
            <div className="dp-card p-5 border-emerald-200 bg-emerald-50/40">
              <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Resolution Summary
              </h3>
              <p className="text-sm text-emerald-900">{dispute.resolutionSummary}</p>
              {dispute.resolvedAt && (
                <p className="text-[11px] text-emerald-700 mt-2">
                  By {dispute.resolvedBy?.name} on {formatDateTime(dispute.resolvedAt)}
                </p>
              )}
            </div>
          )}

          {['apartment_admin', 'admin'].includes(user?.role) && !isClosed && (
            <form onSubmit={handleResolve} className="dp-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-navy-900">Update Resolution Status</h3>
              <div>
                <label className="dp-label">Status</label>
                <select
                  className="dp-input"
                  value={resolveForm.status}
                  onChange={(e) => setResolveForm((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="resolved">Resolve Dispute</option>
                  <option value="under_review">Mark Under Review</option>
                  <option value="rejected">Reject Dispute</option>
                </select>
              </div>
              <div>
                <label className="dp-label">Adjusted Accepted Litres (optional)</label>
                <input
                  type="number"
                  min="0"
                  className="dp-input"
                  value={resolveForm.adjustedAcceptedLitres}
                  onChange={(e) => setResolveForm((p) => ({ ...p, adjustedAcceptedLitres: e.target.value }))}
                />
              </div>
              <div>
                <label className="dp-label">Resolution Summary</label>
                <textarea
                  required
                  rows={3}
                  className="dp-input"
                  placeholder="Document final settlement agreed by both parties..."
                  value={resolveForm.resolutionSummary}
                  onChange={(e) => setResolveForm((p) => ({ ...p, resolutionSummary: e.target.value }))}
                />
              </div>
              <button type="submit" disabled={busy} className="dp-btn-navy w-full">
                {busy ? 'Updating...' : 'Save Decision'}
              </button>
            </form>
          )}

          <div className="dp-card p-5">
            <h3 className="text-sm font-bold text-navy-900 mb-3">Linked Evidence ({evidence.length})</h3>
            {!evidence.length ? (
              <p className="text-xs text-slate-500">No photos attached to this delivery yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {evidence.map((item) => (
                  <EvidenceImage
                    key={item._id}
                    evidenceId={item._id}
                    alt={item.caption || item.category}
                    className="h-24 w-full"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
