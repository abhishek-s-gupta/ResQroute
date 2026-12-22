'use client';

import { useEffect, useState } from 'react';
import { Building2, Clock } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge, SkeletonCard } from '@/components/ui/StatusBadge';

export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetch('/api/hospitals')
      .then((r) => r.json())
      .then((d) => setHospitals(d.hospitals || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Hospital Network & Readiness</h1>
          <p className="text-sm text-slate-500">
            Live bed, ventilator, and specialty availability. Stale or unknown data is never treated as available.
          </p>
        </div>

        {loading ? (
          <SkeletonCard rows={4} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {hospitals.map((h) => (
              <div key={h.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-slate-600 shrink-0" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{h.name}</div>
                      <div className="text-xs text-slate-500">{h.area}</div>
                    </div>
                  </div>
                  <StatusBadge
                    variant={
                      h.confidence === 'confirmed'
                        ? 'confirmed'
                        : h.confidence === 'stale'
                          ? 'warning'
                          : 'neutral'
                    }
                    label={h.confidence.toUpperCase()}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-2.5 rounded-md border border-slate-100">
                  <div>
                    <div className="text-[11px] text-slate-500">ICU Beds</div>
                    <div className="text-sm font-bold text-slate-900">
                      {h.icuBedsAvailable ?? 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">ER Beds</div>
                    <div className="text-sm font-bold text-slate-900">
                      {h.emergencyBedsAvailable ?? 'Unknown'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Ventilators</div>
                    <div className="text-sm font-bold text-slate-900">
                      {h.ventilatorsAvailable ?? 'Unknown'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {h.hasTrauma && (
                    <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">Trauma</span>
                  )}
                  {h.hasNeurosurgery && (
                    <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                      Neurosurgery
                    </span>
                  )}
                  {h.hasOrthopedics && (
                    <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                      Orthopedics
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  <Clock className="w-3 h-3" />
                  <span>Updated: {new Date(h.lastUpdatedAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
