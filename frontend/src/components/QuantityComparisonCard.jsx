import React from 'react';
import { formatLitres, formatPercent, formatPercentAbsolute } from '../utilities/format';
import { StatusBadge } from './ui/StatusBadge';
import { Info } from 'lucide-react';

/**
 * Reusable comparison card displaying the four DropProof quantities:
 * 1. Ordered  2. Supplier Declared  3. Estimated Received  4. Customer Accepted
 */
export default function QuantityComparisonCard({
  orderedLitres,
  supplierDeclaredLitres,
  estimatedReceivedLitres,
  acceptedLitres,
  measurementSummary,
}) {
  const maxVal = Math.max(
    orderedLitres || 0,
    supplierDeclaredLitres || 0,
    estimatedReceivedLitres || 0,
    acceptedLitres || 0,
    1
  );

  const rows = [
    { label: 'Ordered Quantity', value: orderedLitres, color: 'bg-navy-700' },
    { label: 'Supplier Declared', value: supplierDeclaredLitres, color: 'bg-sky-600' },
    {
      label: 'Estimated Received',
      value: estimatedReceivedLitres,
      color: measurementSummary?.isDiscrepant ? 'bg-rose-600' : 'bg-emerald-600',
    },
    { label: 'Customer Accepted', value: acceptedLitres, color: 'bg-teal-600' },
  ];

  return (
    <div className="dp-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-navy-900">Quantity Reconciliation</h3>
          <p className="text-xs text-slate-500">Comparing claimed vs. estimated received litres</p>
        </div>
        {measurementSummary?.discrepancyLevel && measurementSummary.discrepancyLevel !== 'pending' && (
          <StatusBadge status={measurementSummary.discrepancyLevel} />
        )}
      </div>

      <div className="space-y-3.5">
        {rows.map((row) => {
          const pct = row.value !== null && row.value !== undefined ? Math.min(100, (row.value / maxVal) * 100) : 0;
          return (
            <div key={row.label}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-medium text-slate-600">{row.label}</span>
                <span className="font-bold text-navy-900">{formatLitres(row.value)}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  role="progressbar"
                  aria-label={`${row.label}: ${formatLitres(row.value)}`}
                  aria-valuenow={
                    row.value !== null && row.value !== undefined ? Math.round(pct) : 0
                  }
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuetext={`${formatLitres(row.value)} of ${formatLitres(maxVal)}`}
                  className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {measurementSummary?.discrepancyPercent !== null &&
        measurementSummary?.discrepancyPercent !== undefined && (
          <div
            role="group"
            aria-label="Measurement summary: depth change, shortage, and discrepancy"
            className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-center"
          >
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[11px] font-medium text-slate-500">Depth Change</p>
              <p className="text-sm font-bold text-navy-900 mt-0.5">
                {measurementSummary.depthChangeMeters?.toFixed(3)} m
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[11px] font-medium text-slate-500">Shortage</p>
              <p
                className={`text-sm font-bold mt-0.5 ${
                  measurementSummary.shortageLitres > 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {formatLitres(measurementSummary.shortageLitres)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2.5">
              <p className="text-[11px] font-medium text-slate-500">Discrepancy</p>
              <p
                className={`text-sm font-bold mt-0.5 ${
                  measurementSummary.isDiscrepant ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {formatPercent(measurementSummary.discrepancyPercent)}
              </p>
            </div>
          </div>
        )}

      {measurementSummary?.tolerancePercent !== null &&
        measurementSummary?.tolerancePercent !== undefined &&
        measurementSummary?.formulaUsed && (
        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-navy-900/95 px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
              Discrepancy tolerance
            </span>
            <span className="text-sm font-bold text-white">
              {formatPercentAbsolute(measurementSummary.tolerancePercent)}
            </span>
            <span className="text-[11px] text-slate-300">flagged when shortage exceeds tolerance</span>
          </div>
          <p className="mt-2 flex items-start gap-2 text-[11px] text-navy-700">
            <Info aria-hidden="true" className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Formula: {measurementSummary.formulaUsed}. Shortage = declared − estimated;
              positive % = shortage, negative % = surplus.
            </span>
          </p>
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-lg bg-navy-50/70 px-3 py-2 text-[11px] text-navy-700">
        <Info aria-hidden="true" className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <span>
          Estimated volumes are computed from manual depth readings using tank geometry and are not certified physical measurements.
        </span>
      </div>
    </div>
  );
}
