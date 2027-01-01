import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import api from '../services/api';

/**
 * Fetches evidence images through the authenticated API endpoint so
 * private organization photos are never exposed publicly.
 */
export default function EvidenceImage({ evidenceId, alt = 'Evidence image', className = '' }) {
  const [src, setSrc] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    async function load() {
      try {
        const res = await api.get(`/deliveries/evidence/${evidenceId}/file`, {
          responseType: 'blob',
        });
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setSrc(objectUrl);
      } catch {
        if (active) setError(true);
      }
    }

    load();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [evidenceId]);

  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 rounded-lg ${className}`}>
        <ImageOff className="h-6 w-6 mb-1" />
        <span className="text-[11px]">Unavailable</span>
      </div>
    );
  }

  if (!src) {
    return <div className={`bg-slate-200 animate-pulse rounded-lg ${className}`} />;
  }

  return <img src={src} alt={alt} className={`object-cover rounded-lg ${className}`} />;
}
