'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  HeartPulse,
  Building2,
  Ambulance,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Copy,
  Check,
} from 'lucide-react';
import { SkeletonCard } from '@/components/ui/StatusBadge';

const stageLabels: Record<string, string> = {
  emergency_reported: 'Emergency Reported',
  ambulance_assigned: 'Ambulance Assigned',
  ambulance_at_scene: 'Ambulance Arrived at Scene',
  patient_picked_up: 'Patient Picked Up',
  hospital_pre_alert_sent: 'Hospital Pre-Alert Sent',
  hospital_confirmed: 'Hospital Confirmed Readiness',
  ambulance_at_hospital: 'Arrived at Hospital',
  handover_completed: 'Safe Handover Complete',
};

export default function FamilyTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] p-6">
          <div className="max-w-2xl mx-auto">
            <SkeletonCard rows={4} />
          </div>
        </div>
      }
    >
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
  const [copied, setCopied] = useState(false);

  const load = () => {
    fetch(`/api/track/${token}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('Invalid or expired tracking token');
        return r.json();
      })
      .then((d) => setData(d.tracking))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('timeline_updated', load);
    es.addEventListener('patient_updated', load);
    es.addEventListener('pre_alert_updated', load);
    return () => es.close();
  }, [token]);

  const copyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Deduplicate timeline stages keeping the earliest/latest unique stage
  const uniqueTimeline: { stage: string; timestamp: string }[] = [];
  const seenStages = new Set<string>();
  for (const item of data?.timeline || []) {
    if (!seenStages.has(item.stage)) {
      seenStages.add(item.stage);
      uniqueTimeline.push(item);
    }
  }

  const isHandoverDone = data?.status === 'handover_completed';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* 1. Clean Light-Mode Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="font-bold text-slate-900">ResQRoute</span>
            <span className="text-slate-300">|</span>
            <span className="font-medium text-slate-600 hidden sm:inline">
              Authorized Family Tracking
            </span>
          </div>
          <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-medium">
            Read-Only Access
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Live Updates Active</span>
        </div>
      </header>

      {/* 2. Centered Tracking Card */}
      <main className="max-w-2xl mx-auto my-8 px-4">
        {loading ? (
          <SkeletonCard rows={5} />
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-2xl p-6 text-center text-sm text-red-600 shadow-sm">
            {error}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 space-y-6">
              {/* Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-5 border-b border-slate-100">
                <div className="space-y-1.5">
                  <span className="inline-block bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md text-xs font-mono">
                    TRACKING TOKEN: {token}
                  </span>
                  <h1 className="text-xl font-bold text-slate-900">
                    {data.patientLabel}
                  </h1>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 self-start ${
                    isHandoverDone
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isHandoverDone ? 'bg-emerald-600' : 'bg-amber-500 animate-pulse'
                    }`}
                  />
                  {data.status.replace(/_/g, ' ').toUpperCase()}
                </span>
              </div>

              {/* 3. 2-Column Destination & Ambulance Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Destination Hospital
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {data.hospital ? data.hospital.name : 'Matching in Progress'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {data.hospital ? `${data.hospital.area}, Mumbai` : 'Verifying ICU & ER readiness'}
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Ambulance className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Assigned Ambulance
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {data.ambulance ? data.ambulance.vehicleNumber : 'Awaiting Dispatch'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {data.ambulance
                        ? data.ambulance.status.replace(/_/g, ' ')
                        : 'Crew will be assigned shortly'}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Vertical Journey Milestones Timeline */}
              <div className="space-y-3">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Journey Milestones
                </h2>

                <div className="border-l-2 border-slate-200 ml-2.5 pl-5 space-y-4">
                  {uniqueTimeline.map((t, idx) => (
                    <div key={idx} className="relative flex items-center justify-between gap-4">
                      <span className="absolute -left-[29px] w-4 h-4 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-medium text-slate-900">
                        {stageLabels[t.stage] || t.stage.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">
                        {new Date(t.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}

                  {!isHandoverDone && (
                    <>
                      <div className="relative flex items-center justify-between gap-4">
                        <span className="absolute -left-[27px] w-3 h-3 rounded-full bg-amber-500 ring-4 ring-amber-100 animate-pulse" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {data.ambulance
                              ? 'En Route / In Transit'
                              : 'Awaiting Ambulance Dispatch'}
                          </div>
                          <div className="text-xs text-slate-500">
                            {data.ambulance
                              ? 'Ambulance is actively coordinating transport'
                              : 'Dispatch command is assigning the nearest unit'}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full shrink-0">
                          Active Now
                        </span>
                      </div>

                      <div className="relative flex items-center justify-between gap-4 opacity-50">
                        <span className="absolute -left-[26px] w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="text-sm font-medium text-slate-600">
                          Safe Handover Complete
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 5. Privacy Footer Strip */}
            <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Authorized read-only view • Personal location and medical details protected
              </span>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-md text-slate-700 hover:bg-slate-100 font-medium shrink-0"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy Tracking Link'}</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
