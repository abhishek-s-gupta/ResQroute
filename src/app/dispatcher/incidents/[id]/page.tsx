'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Ambulance as AmbulanceIcon,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  Clock,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge, SkeletonCard } from '@/components/ui/StatusBadge';

export default function IncidentDetailPage() {
  return (
    <Suspense fallback={<AppShell><SkeletonCard rows={5} /></AppShell>}>
      <IncidentDetailContent />
    </Suspense>
  );
}

function IncidentDetailContent() {
  const params = useParams();
  const incidentId = Number(params.id);

  const [incident, setIncident] = useState<any>(null);
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [matchingPatientId, setMatchingPatientId] = useState<number | null>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [matchingLoading, setMatchingLoading] = useState(false);

  const loadData = async () => {
    try {
      const [incRes, ambRes, hospRes] = await Promise.all([
        fetch('/api/incidents'),
        fetch('/api/ambulances'),
        fetch('/api/hospitals'),
      ]);
      if (incRes.ok) {
        const all = (await incRes.json()).incidents || [];
        setIncident(all.find((i: any) => i.id === incidentId) || null);
      }
      if (ambRes.ok) setAmbulances((await ambRes.json()).ambulances || []);
      if (hospRes.ok) setHospitals((await hospRes.json()).hospitals || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const es = new EventSource('/api/events');
    const refresh = () => loadData();
    es.addEventListener('pre_alert_updated', refresh);
    es.addEventListener('ambulance_updated', refresh);
    es.addEventListener('patient_updated', refresh);
    es.addEventListener('reroute_required', refresh);
    es.addEventListener('timeline_updated', refresh);
    return () => es.close();
  }, [incidentId]);

  const runMatching = async (patientId: number, excludeIds: number[] = []) => {
    setMatchingPatientId(patientId);
    setMatchingLoading(true);
    try {
      const res = await fetch('/api/matching', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId, excludeHospitalIds: excludeIds }),
      });
      if (res.ok) {
        const data = await res.json();
        setMatches(data.matches || []);
      }
    } finally {
      setMatchingLoading(false);
    }
  };

  const sendPreAlert = async (patientId: number, hospitalId: number) => {
    await fetch('/api/pre-alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId, hospitalId }),
    });
    setMatchingPatientId(null);
    await loadData();
  };

  const assignAmbulance = async (patientId: number, ambulanceId: number) => {
    await fetch('/api/ambulances', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ambulanceId, assignToPatientId: patientId }),
    });
    await loadData();
  };

  if (loading) {
    return (
      <AppShell>
        <SkeletonCard rows={5} />
      </AppShell>
    );
  }

  if (!incident) {
    return (
      <AppShell>
        <div className="text-sm text-slate-600">Incident not found.</div>
      </AppShell>
    );
  }

  const availableAmbulances = ambulances.filter((a) => a.status === 'available');

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dispatcher/incidents"
            className="p-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900">{incident.title}</h1>
              <StatusBadge variant="critical" label={incident.severity.toUpperCase()} pulse />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{incident.address}</p>
          </div>
        </div>

        {/* Multi-Patient Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {incident.patients?.map((p: any) => {
            const assignedHosp = hospitals.find((h) => h.id === p.assignedHospitalId);
            const assignedAmb = ambulances.find((a) => a.id === p.assignedAmbulanceId);
            const reqs = p.requirements || {};

            return (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{p.label}</h3>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Track Token: <span className="font-mono">{p.familyTrackingToken}</span>
                      </div>
                    </div>
                    <StatusBadge
                      variant={p.triageLevel === 'critical' ? 'critical' : 'warning'}
                      label={p.triageLevel.toUpperCase()}
                    />
                  </div>

                  {/* Reroute Alert Banner */}
                  {p.rerouteRequired && (
                    <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 space-y-1.5">
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                        Reroute Required
                      </div>
                      <div>{p.rerouteReason}</div>
                      <button
                        onClick={() => runMatching(p.id, p.assignedHospitalId ? [p.assignedHospitalId] : [])}
                        className="px-2.5 py-1 bg-red-600 text-white rounded text-[11px] font-medium hover:bg-red-700"
                      >
                        Find Backup Hospital
                      </button>
                    </div>
                  )}

                  {/* Requirements */}
                  <div className="flex flex-wrap gap-1.5">
                    {reqs.needsIcu && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                        ICU
                      </span>
                    )}
                    {reqs.needsTrauma && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                        Trauma
                      </span>
                    )}
                    {reqs.needsNeurosurgery && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                        Neurosurgery
                      </span>
                    )}
                    {reqs.needsOrthopedics && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                        Orthopedics
                      </span>
                    )}
                    {reqs.needsVentilator && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                        Ventilator
                      </span>
                    )}
                  </div>
                  {reqs.notes && <p className="text-xs text-slate-600">{reqs.notes}</p>}

                  {/* Hospital Assignment */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">
                      Hospital Assignment
                    </div>
                    {assignedHosp ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-900">{assignedHosp.name}</span>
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
                    ) : (
                      <div className="text-xs text-slate-400">No hospital matched yet</div>
                    )}
                    {p.preAlertStatus === 'rejected' && p.rejectionReason && (
                      <div className="text-[11px] text-red-600">
                        Reason: {p.rejectionReason}
                      </div>
                    )}
                  </div>

                  {/* Ambulance Assignment */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">
                      Ambulance
                    </div>
                    {assignedAmb ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-900">
                          {assignedAmb.vehicleNumber} ({assignedAmb.type})
                        </span>
                        <StatusBadge
                          variant="warning"
                          label={assignedAmb.status.replace(/_/g, ' ').toUpperCase()}
                        />
                      </div>
                    ) : (
                      <select
                        onChange={(e) => {
                          if (e.target.value) assignAmbulance(p.id, Number(e.target.value));
                        }}
                        defaultValue=""
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-slate-50"
                      >
                        <option value="" disabled>
                          Assign available ambulance...
                        </option>
                        {availableAmbulances.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.vehicleNumber} ({a.type}) — {a.crewName}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-slate-100 flex gap-2">
                  <button
                    onClick={() =>
                      runMatching(
                        p.id,
                        p.preAlertStatus === 'rejected' && p.assignedHospitalId
                          ? [p.assignedHospitalId]
                          : []
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-md"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {assignedHosp ? 'Re-Match Hospital' : 'Match Hospital'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Intelligent Hospital Matching Panel */}
        {matchingPatientId && (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Intelligent Hospital Matching Results
                </h2>
                <p className="text-xs text-slate-500">
                  Ranked by capability fit, verified readiness freshness, and OSRM road ETA.
                </p>
              </div>
              <button
                onClick={() => setMatchingPatientId(null)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>

            {matchingLoading ? (
              <SkeletonCard rows={3} />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matches.map((m) => (
                  <div
                    key={m.hospital.id}
                    className={`p-4 rounded-lg border ${
                      m.eligible ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {m.hospital.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {m.hospital.area} • {m.distanceKm} km •{' '}
                          <span className="font-semibold text-slate-800">{m.etaMinutes} min ETA</span>
                        </div>
                      </div>
                      <StatusBadge
                        variant={
                          m.eligible
                            ? 'confirmed'
                            : m.confidence === 'stale'
                              ? 'warning'
                              : 'neutral'
                        }
                        label={m.eligible ? 'ELIGIBLE' : m.confidence.toUpperCase()}
                      />
                    </div>

                    <div className="mt-3 space-y-1">
                      {m.reasons.map((r: string, idx: number) => (
                        <div key={idx} className="flex items-center gap-1.5 text-xs text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{r}</span>
                        </div>
                      ))}
                      {m.exclusionReasons.map((r: string, idx: number) => (
                        <div key={idx} className="flex items-center gap-1.5 text-xs text-red-600">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>

                    {m.eligible && (
                      <button
                        onClick={() => sendPreAlert(matchingPatientId, m.hospital.id)}
                        className="mt-4 w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-md"
                      >
                        Select & Send Pre-Alert
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Golden Hour Timeline */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">Golden Hour Incident Timeline</h2>
          </div>
          <div className="space-y-3">
            {incident.timeline?.map((ev: any) => (
              <div key={ev.id} className="flex items-start gap-3 text-xs">
                <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                <div>
                  <span className="font-semibold text-slate-900">
                    {ev.stage.replace(/_/g, ' ').toUpperCase()}
                  </span>{' '}
                  <span className="text-slate-500">
                    • {new Date(ev.timestamp).toLocaleTimeString()} • {ev.actorName}
                  </span>
                  {ev.notes && <div className="text-slate-600 mt-0.5">{ev.notes}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
