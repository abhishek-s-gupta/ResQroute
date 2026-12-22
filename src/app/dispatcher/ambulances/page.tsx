'use client';

import { useEffect, useState } from 'react';
import { Ambulance as AmbulanceIcon, Phone } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge, SkeletonCard } from '@/components/ui/StatusBadge';

export default function AmbulancesPage() {
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/ambulances')
      .then((r) => r.json())
      .then((d) => setAmbulances(d.ambulances || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Ambulance Fleet</h1>
          <p className="text-sm text-slate-500">
            Active emergency vehicles, crew assignments, and live GPS coordinates.
          </p>
        </div>

        {loading ? (
          <SkeletonCard rows={4} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ambulances.map((a) => (
              <div
                key={a.id}
                className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                    <AmbulanceIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {a.vehicleNumber} • {a.type}
                    </div>
                    <div className="text-xs text-slate-600">{a.crewName}</div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                      <Phone className="w-3 h-3" /> {a.crewPhone}
                    </div>
                  </div>
                </div>
                <StatusBadge
                  variant={a.status === 'available' ? 'confirmed' : 'warning'}
                  label={a.status.replace(/_/g, ' ').toUpperCase()}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
