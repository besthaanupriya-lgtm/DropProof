import React from 'react';
import { formatLitres } from '../utilities/format';

/**
 * Visual preview of a tank's fill change from before-delivery to after-delivery depth.
 */
export default function TankGaugePreview({ tank, beforeDepth, afterDepth }) {
  if (!tank) return null;
  const maxH = Number(tank.maxHeightMeters) || 1;
  const beforePct = Math.min(100, Math.max(0, ((Number(beforeDepth) || 0) / maxH) * 100));
  const afterPct = Math.min(100, Math.max(0, ((Number(afterDepth) || 0) / maxH) * 100));

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-center gap-5">
      <div className="relative h-28 w-20 shrink-0 rounded-lg border-2 border-navy-800 bg-white overflow-hidden">
        {afterDepth !== null && afterDepth !== undefined && (
          <div
            className="absolute bottom-0 left-0 right-0 bg-emerald-400/50 transition-all duration-500"
            style={{ height: `${afterPct}%` }}
          />
        )}
        {beforeDepth !== null && beforeDepth !== undefined && (
          <div
            className="absolute bottom-0 left-0 right-0 bg-navy-800/75 border-t-2 border-navy-900 transition-all duration-500"
            style={{ height: `${beforePct}%` }}
          />
        )}
        <span className="absolute top-1 right-1 text-[9px] font-bold text-navy-600">{maxH}m</span>
      </div>
      <div className="space-y-1.5 text-xs">
        <p className="font-bold text-navy-900 text-sm">{tank.name}</p>
        <p className="text-slate-600 capitalize">
          {tank.shape} · Capacity: <strong className="text-navy-900">{formatLitres(tank.capacityLitres)}</strong>
        </p>
        <p className="text-slate-500 font-mono text-[11px]">
          {tank.shape === 'rectangular'
            ? `Formula: ${tank.lengthMeters}m × ${tank.widthMeters}m × Δh × 1000`
            : `Formula: π × (${tank.radiusMeters}m)² × Δh × 1000`}
        </p>
        <div className="flex items-center gap-3 pt-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
            <span className="h-2.5 w-2.5 rounded-xs bg-navy-800 inline-block" /> Before ({beforeDepth ?? '—'} m)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-400 inline-block" /> Added (after: {afterDepth ?? '—'} m)
          </span>
        </div>
      </div>
    </div>
  );
}
