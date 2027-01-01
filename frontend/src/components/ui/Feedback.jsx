import React from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, Inbox } from 'lucide-react';

export function Alert({ type = 'info', title, children, className = '' }) {
  const styles = {
    error: 'bg-rose-50 border-rose-200 text-rose-800',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    info: 'bg-navy-50 border-navy-200 text-navy-800',
  };
  const icons = {
    error: <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />,
    success: <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />,
    warning: <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />,
    info: <Info className="h-4 w-4 shrink-0 mt-0.5 text-navy-600" />,
  };

  return (
    <div className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${styles[type]} ${className}`}>
      {icons[type]}
      <div className="min-w-0">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="h-12 w-12 rounded-xl bg-navy-50 text-navy-500 flex items-center justify-center mb-3">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
