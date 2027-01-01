import React from 'react';
import { STATUS_LABELS } from '../../utilities/format';

const VARIANT_CLASSES = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  accepted: 'bg-sky-50 text-sky-700 ring-sky-200',
  scheduled: 'bg-sky-50 text-sky-700 ring-sky-200',
  dispatched: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  otp_verified: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  in_progress: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 ring-slate-200',
  disputed: 'bg-rose-50 text-rose-700 ring-rose-200',
  open: 'bg-rose-50 text-rose-700 ring-rose-200',
  supplier_responded: 'bg-amber-50 text-amber-700 ring-amber-200',
  under_review: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  none: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  minor: 'bg-amber-50 text-amber-700 ring-amber-200',
  major: 'bg-orange-50 text-orange-700 ring-orange-200',
  critical: 'bg-rose-50 text-rose-700 ring-rose-200',
  default: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export function StatusBadge({ status, label }) {
  const classes = VARIANT_CLASSES[status] || VARIANT_CLASSES.default;
  const text = label || STATUS_LABELS[status] || status || 'Unknown';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${classes}`}>
      {text}
    </span>
  );
}
