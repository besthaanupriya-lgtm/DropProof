export function formatLitres(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 1 })} L`;
}

export function formatCurrency(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}%`;
}

/**
 * Formats a percentage without a sign — for thresholds like tolerance
 * where "+5%" would be misleading (it is a limit, not a direction).
 */
export function formatPercentAbsolute(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `${Math.abs(Number(value)).toFixed(2)}%`;
}

export function getRoleLabel(role) {
  const map = {
    apartment_admin: 'Apartment Admin',
    supplier: 'Water Supplier',
    admin: 'Platform Admin',
  };
  return map[role] || role;
}

export function getDefaultRouteForRole(role) {
  if (role === 'supplier') return '/supplier/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  return '/apartment/dashboard';
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  scheduled: 'Scheduled',
  otp_verified: 'OTP Verified',
  in_progress: 'In Progress',
  completed: 'Completed',
  disputed: 'Disputed',
  open: 'Open',
  supplier_responded: 'Supplier Responded',
  under_review: 'Under Review',
  resolved: 'Resolved',
  none: 'Within Tolerance',
  minor: 'Minor Variance',
  major: 'Major Shortage',
  critical: 'Critical Shortage',
};
