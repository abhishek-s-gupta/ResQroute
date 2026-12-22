'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { HeartHandshake, Building2, Ambulance, Clock, ArrowLeft } from 'lucide-react';
import { StatusBadge, SkeletonCard } from '@/components/ui/StatusBadge';

export default function FamilyTrackingPage() {
  return (
    <Suspense fallback={<div className="p-6"><SkeletonCard rows={4} /></div>}>
      <FamilyTrackingContent />
    </Suspense>
  );
}

function FamilyTrackingContent() {
  const params = useParams();
  const token = params.token as string;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/track/${token}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('Invalid or expired tracking token');
        return r.json();
      })
      .then((d) => setData(d.tracking))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="h-14 bg-[#0f172a] text-white px-6 flex items-center gap-3">
        <Link href="/" className="p-1.5 rounded bg-slate-800 hover:bg-slate-700">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <HeartHandshake className="w-5 h-5 text-red-400" />
        <span className="font-semibold text-sm">ResQRoute • Authorized Family Tracking</span>
      </header>

      <main className="max-w-xl mx-auto p-6 space-y-4">
        {loading ? (
          <SkeletonCard rows={4} />
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-lg p-6 text-center text-sm text-red-600">
            {error}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-slate-500">Tracking Token: {token}</div>
                <h1 className="text-lg font-bold text-slate-900 mt-0.5">{data.patientLabel}</h1>
              </div>
              <StatusBadge
                variant={data.status === 'handover_completed' ? 'confirmed' : 'warning'}
                label={data.status.replace(/_/g, ' ').toUpperCase()}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-emerald-600 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Destination Hospital</div>
                  <div className="text-slate-600">
                    {data.hospital ? `${data.hospital.name} (${data.hospital.area})` : 'Matching in progress'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Ambulance className="w-4 h-4 text-blue-600 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Assigned Ambulance</div>
                  <div className="text-slate-600">
                    {data.ambulance
                      ? `${data.ambulance.vehicleNumber} • ${data.ambulance.status.replace(/_/g, ' ')}`
                      : 'Awaiting dispatch'}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>Journey Milestones</span>
              </div>
              <div className="space-y-2">
                {data.timeline?.map((t: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {t.stage.replace(/_/g, ' ').toUpperCase()}
                    </span>
                    <span className="text-slate-400">
                      {new Date(t.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
