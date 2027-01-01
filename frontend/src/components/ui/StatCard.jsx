import React from 'react';

export function StatCard({ label, value, subtext, icon: Icon, accent = 'navy' }) {
  const accentStyles = {
    navy: 'bg-navy-900 text-white',
    emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    sky: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  };

  return (
    <div className="dp-card p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-navy-900 mt-1.5 tracking-tight truncate">{value}</p>
        {subtext && <p className="text-xs text-slate-500 mt-1 truncate">{subtext}</p>}
      </div>
      {Icon && (
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${accentStyles[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 tracking-tight">{title}</h1>
        {description && <p className="text-sm text-slate-500 mt-1">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
}
