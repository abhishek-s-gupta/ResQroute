'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, CheckCircle2, XCircle, RefreshCw, ArrowLeft } from 'lucide-react';
import { StatusBadge, SkeletonCard } from '@/components/ui/StatusBadge';

export default function HospitalDashboardPage() {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<number>(1);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [icuBeds, setIcuBeds] = useState<number>(4);
  const [erBeds, setErBeds] = useState<number>(8);
  const [vents, setVents] = useState<number>(3);
  const [status, setStatus] = useState<'available' | 'unavailable'>('available');
  const [saving, setSaving] = useState(false);

  const [rejectingPatientId, setRejectingPatientId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const load = async () => {
    try {
      const [hRes, iRes] = await Promise.all([
        fetch('/api/hospitals'),
        fetch('/api/incidents'),
      ]);
      if (hRes.ok) {
        const hs = (await hRes.json()).hospitals || [];
        setHospitals(hs);
        const current = hs.find((h: any) => h.id === selectedHospitalId) || hs[0];
        if (current) {
          setSelectedHospitalId(current.id);
          setIcuBeds(current.icuBedsAvailable ?? 0);
          setErBeds(current.emergencyBedsAvailable ?? 0);
          setVents(current.ventilatorsAvailable ?? 0);
          setStatus(current.resourceStatus === 'unavailable' ? 'unavailable' : 'available');
        }
      }
      if (iRes.ok) setIncidents((await iRes.json()).incidents || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('pre_alert_updated', load);
    es.addEventListener('hospital_updated', load);
    return () => es.close();
  }, [selectedHospitalId]);

  const updateResources = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/hospitals', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-resq-role': 'hospital',
          'x-resq-user': 'Dr. Ananya Rao (Hospital ER)',
        },
        body: JSON.stringify({
          hospitalId: selectedHospitalId,
          icuBedsAvailable: icuBeds,
          emergencyBedsAvailable: erBeds,
          ventilatorsAvailable: vents,
          resourceStatus: status,
        }),
      });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const respondPreAlert = async (patientId: number, action: 'accept' | 'reject') => {
    if (action === 'reject' && rejectionReason.trim().length < 3) return;
    await fetch('/api/pre-alerts', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-resq-role': 'hospital',
        'x-resq-user': 'Dr. Ananya Rao (Hospital ER)',
      },
      body: JSON.stringify({
        patientId,
        action,
        rejectionReason: action === 'reject' ? rejectionReason : undefined,
      }),
    });
    setRejectingPatientId(null);
    setRejectionReason('');
    await load();
  };

  const incomingPatients = incidents
    .flatMap((i) => i.patients || [])
    .filter((p) => p.assignedHospitalId === selectedHospitalId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="h-16 bg-[#0f172a] text-white px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-1.5 rounded bg-slate-800 hover:bg-slate-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Building2 className="w-5 h-5 text-emerald-400" />
          <span className="font-semibold">ResQRoute • Hospital ER Console</span>
        </div>
        <select
          value={selectedHospitalId}
          onChange={(e) => setSelectedHospitalId(Number(e.target.value))}
          className="bg-slate-800 border border-slate-700 text-xs rounded px-3 py-1.5 text-white"
        >
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </header>

      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Resource Management */}
        <form
          onSubmit={updateResources}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Live Resource Readiness</h2>
            <StatusBadge
              variant={status === 'available' ? 'confirmed' : 'critical'}
              label={status.toUpperCase()}
            />
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">ICU Beds Available</label>
              <input
                type="number"
                min={0}
                value={icuBeds}
                onChange={(e) => setIcuBeds(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Emergency Beds Available
              </label>
              <input
                type="number"
                min={0}
                value={erBeds}
                onChange={(e) => setErBeds(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Ventilators Available
              </label>
              <input
                type="number"
                min={0}
                value={vents}
                onChange={(e) => setVents(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Overall Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-200 rounded-md"
              >
                <option value="available">Available</option>
                <option value="unavailable">Unavailable (Triggers Reroute)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-md flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {saving ? 'Updating...' : 'Confirm & Timestamp Readiness'}
          </button>
        </form>

        {/* Incoming Pre-Alert Queue */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            Incoming Patient Pre-Alerts ({incomingPatients.length})
          </h2>

          {loading ? (
            <SkeletonCard rows={3} />
          ) : incomingPatients.length === 0 ? (
            <div className="text-xs text-slate-500 py-8 text-center">
              No incoming pre-alerts for this hospital.
            </div>
          ) : (
            <div className="space-y-3">
              {incomingPatients.map((p) => (
                <div
                  key={p.id}
                  className="p-4 border border-slate-200 rounded-lg space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{p.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Status: {p.status.replace(/_/g, ' ').toUpperCase()}
                      </div>
                    </div>
                    <StatusBadge
                      variant={
                        p.preAlertStatus === 'accepted'
                          ? 'confirmed'
                          : p.preAlertStatus === 'rejected'
                            ? 'critical'
                            : 'warning'
                      }
                      label={p.preAlertStatus.toUpperCase()}
                    />
                  </div>

                  {p.preAlertStatus === 'pending' && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => respondPreAlert(p.id, 'accept')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-md"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept Patient
                      </button>
                      <button
                        onClick={() => setRejectingPatientId(p.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-md"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}

                  {rejectingPatientId === p.id && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-md space-y-2">
                      <label className="block text-xs font-medium text-red-800">
                        Mandatory Rejection Reason
                      </label>
                      <input
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="e.g., ICU bed just occupied by walk-in trauma"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-red-200 rounded"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setRejectingPatientId(null)}
                          className="text-xs text-slate-600 px-2 py-1"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => respondPreAlert(p.id, 'reject')}
                          className="px-3 py-1 bg-red-600 text-white text-xs rounded"
                        >
                          Confirm Rejection
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
