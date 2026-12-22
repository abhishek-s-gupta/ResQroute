'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowLeft,
  BedDouble,
  Activity,
  Wind,
  Plus,
  Minus,
  Inbox,
} from 'lucide-react';
import { StatusBadge, SkeletonCard } from '@/components/ui/StatusBadge';

export default function HospitalDashboardPage() {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<number>(1);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'accepted' | 'history'>('pending');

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

  const selectedHospital = hospitals.find((h) => h.id === selectedHospitalId);
  const incomingPatients = incidents
    .flatMap((i) => i.patients || [])
    .filter((p) => p.assignedHospitalId === selectedHospitalId);

  const pendingList = incomingPatients.filter((p) => p.preAlertStatus === 'pending');
  const acceptedList = incomingPatients.filter((p) => p.preAlertStatus === 'accepted');
  const historyList = incomingPatients.filter(
    (p) => p.preAlertStatus === 'rejected' || p.status === 'handover_completed'
  );

  const displayedList =
    activeTab === 'pending'
      ? pendingList
      : activeTab === 'accepted'
        ? acceptedList
        : historyList;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* 1. Light-Mode Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="font-bold text-slate-900">ResQRoute</span>
            <span className="text-slate-300">|</span>
            <span className="font-medium text-slate-600">Hospital ER Console</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Verified Live
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline text-xs text-slate-500">
            Last synced: just now
          </span>
          <select
            value={selectedHospitalId}
            onChange={(e) => setSelectedHospitalId(Number(e.target.value))}
            className="bg-white border border-slate-200 text-xs font-medium rounded-lg px-3 py-2 text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 2. Left Column: Live Resource Readiness */}
        <form
          onSubmit={updateResources}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5 h-fit"
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Live Resource Readiness
              </h2>
              <StatusBadge
                variant={status === 'available' ? 'confirmed' : 'critical'}
                label={status.toUpperCase()}
              />
            </div>
            <p className="text-xs text-slate-500">
              Confirm bed capacity so dispatchers can route patients safely.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                label: 'ICU Beds Available',
                value: icuBeds,
                setValue: setIcuBeds,
                icon: BedDouble,
              },
              {
                label: 'Emergency Beds Available',
                value: erBeds,
                setValue: setErBeds,
                icon: Activity,
              },
              {
                label: 'Ventilators Available',
                value: vents,
                setValue: setVents,
                icon: Wind,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="border border-slate-200 rounded-xl bg-slate-50/50 p-3 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-medium text-slate-700">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => item.setValue(Math.max(0, item.value - 1))}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-slate-900">
                      {item.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => item.setValue(item.value + 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Overall Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl"
              >
                <option value="available">Available</option>
                <option value="unavailable">Unavailable (Triggers Reroute)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {saving ? 'Updating...' : 'Confirm & Timestamp Readiness'}
            </button>
            <p className="text-[11px] text-slate-400 text-center">
              Freshness expires in 30 mins
            </p>
          </div>
        </form>

        {/* 3. Right Column: Incoming Patient Pre-Alerts */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm min-h-[460px] flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-slate-900">
                Incoming Patient Pre-Alerts
              </h2>
              <span className="bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-0.5 rounded-full text-xs font-medium">
                {pendingList.length} Pending
              </span>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-medium mt-2">
            {[
              { id: 'pending', label: `Pending (${pendingList.length})` },
              { id: 'accepted', label: `Accepted (${acceptedList.length})` },
              { id: 'history', label: 'History' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2.5 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-6">
              <SkeletonCard rows={3} />
            </div>
          ) : displayedList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <div className="bg-emerald-50 border border-emerald-100 text-emerald-600 p-4 rounded-full mb-4">
                <Inbox className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">All caught up</h3>
              <p className="text-sm text-slate-500 max-w-md mt-1.5">
                No incoming pre-alerts for{' '}
                {selectedHospital?.name?.replace(' (Sim)', '') || 'this hospital'} right
                now. Incoming emergency dispatches will appear here in real time.
              </p>
              <div className="bg-slate-50 border border-slate-200 text-slate-600 px-3 py-1 rounded-full text-xs font-medium mt-4 inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Listening for Live Pre-Alerts
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-4">
              {displayedList.map((p) => (
                <div
                  key={p.id}
                  className="p-4 border border-slate-200 rounded-xl space-y-3"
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept Patient
                      </button>
                      <button
                        onClick={() => setRejectingPatientId(p.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}

                  {rejectingPatientId === p.id && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-2">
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
