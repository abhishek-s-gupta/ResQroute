'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Ambulance as AmbulanceIcon,
  Building2,
  Clock,
  ArrowRight,
  Users,
  Activity,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ResQMap, MapMarker } from '@/components/map/ResQMap';
import { StatusBadge, SkeletonCard, EmptyState } from '@/components/ui/StatusBadge';

export default function DispatcherOverviewPage() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadAll = async () => {
    try {
      const [incRes, hospRes, ambRes] = await Promise.all([
        fetch('/api/incidents'),
        fetch('/api/hospitals'),
        fetch('/api/ambulances'),
      ]);
      if (incRes.ok) setIncidents((await incRes.json()).incidents || []);
      if (hospRes.ok) setHospitals((await hospRes.json()).hospitals || []);
      if (ambRes.ok) setAmbulances((await ambRes.json()).ambulances || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const es = new EventSource('/api/events');
    const refresh = () => loadAll();
    es.addEventListener('incident_created', refresh);
    es.addEventListener('hospital_updated', refresh);
    es.addEventListener('ambulance_updated', refresh);
    es.addEventListener('pre_alert_updated', refresh);
    es.addEventListener('patient_updated', refresh);
    es.addEventListener('reroute_required', refresh);
    return () => es.close();
  }, []);

  const activeIncidents = incidents.filter((i) => i.status === 'active');
  const totalPatients = incidents.reduce((acc, i) => acc + (i.patients?.length || 0), 0);
  const availableAmbulances = ambulances.filter((a) => a.status === 'available').length;
  const confirmedHospitals = hospitals.filter((h) => h.confidence === 'confirmed').length;

  const markers: MapMarker[] = [
    ...activeIncidents.map((i) => ({
      id: `inc-${i.id}`,
      type: 'incident' as const,
      lat: i.lat,
      lng: i.lng,
      title: i.title,
      subtitle: `${i.patients?.length || 0} patients • ${i.severity.toUpperCase()}`,
      statusColor: '#dc2626',
    })),
    ...hospitals.map((h) => ({
      id: `hosp-${h.id}`,
      type: 'hospital' as const,
      lat: h.lat,
      lng: h.lng,
      title: h.name,
      subtitle:
        h.confidence === 'confirmed'
          ? `ICU: ${h.icuBedsAvailable} | ER: ${h.emergencyBedsAvailable}`
          : `Status: ${h.confidence.toUpperCase()}`,
      statusColor:
        h.confidence === 'confirmed'
          ? '#16a34a'
          : h.confidence === 'stale'
            ? '#d97706'
            : '#64748b',
    })),
    ...ambulances.map((a) => ({
      id: `amb-${a.id}`,
      type: 'ambulance' as const,
      lat: a.currentLat,
      lng: a.currentLng,
      title: a.vehicleNumber,
      subtitle: `${a.type} • ${a.status.replace(/_/g, ' ')}`,
      statusColor: '#2563eb',
    })),
  ];

  const recentTimeline = incidents
    .flatMap((i) => i.timeline || [])
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  return (
    <AppShell searchQuery={search} onSearchChange={setSearch}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Emergency Dispatch Control Center
            </h1>
            <p className="text-sm text-slate-500">
              Real-time coordination across Mumbai incidents, hospital readiness, and ambulance fleet.
            </p>
          </div>
          <Link
            href="/dispatcher/incidents"
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-md transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            Manage Incidents
          </Link>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>ACTIVE INCIDENTS</span>
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {loading ? '—' : activeIncidents.length}
            </div>
            <div className="text-xs text-slate-500 mt-1">{totalPatients} total patients tracked</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>AVAILABLE AMBULANCES</span>
              <AmbulanceIcon className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {loading ? '—' : `${availableAmbulances} / ${ambulances.length}`}
            </div>
            <div className="text-xs text-slate-500 mt-1">ALS, BLS & Mobile ICU</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>CONFIRMED HOSPITALS</span>
              <Building2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {loading ? '—' : `${confirmedHospitals} / ${hospitals.length}`}
            </div>
            <div className="text-xs text-slate-500 mt-1">Freshness &lt; 30m verified</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>PATIENTS IN TRANSIT</span>
              <Users className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-2">
              {loading
                ? '—'
                : incidents
                    .flatMap((i) => i.patients || [])
                    .filter((p) => p.status !== 'awaiting_dispatch' && p.status !== 'handover_completed')
                    .length}
            </div>
            <div className="text-xs text-slate-500 mt-1">Active Golden Hour cases</div>
          </div>
        </div>

        {/* Main Grid: Map + Active Incidents */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Live Operational Map (Mumbai)
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Incident
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Hospital
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Ambulance
                </span>
              </div>
            </div>
            <ResQMap markers={markers} height="380px" />
          </div>

          {/* Active Incidents List */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">Active Incidents</h2>
              <Link href="/dispatcher/incidents" className="text-xs text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto">
              {loading ? (
                <SkeletonCard rows={3} />
              ) : activeIncidents.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No active incidents"
                  description="All emergencies have been resolved."
                />
              ) : (
                activeIncidents.map((inc) => (
                  <Link
                    key={inc.id}
                    href={`/dispatcher/incidents/${inc.id}`}
                    className="block p-3 rounded-md border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-xs text-slate-900">{inc.title}</div>
                      <StatusBadge variant="critical" label={inc.severity.toUpperCase()} pulse />
                    </div>
                    <div className="text-xs text-slate-500 mt-1 line-clamp-1">{inc.address}</div>
                    <div className="flex items-center justify-between mt-2.5 text-xs">
                      <span className="text-slate-700 font-medium">
                        {inc.patients?.length || 0} Patient(s)
                      </span>
                      <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
                        Coordinate <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Bottom Grid: Hospital Readiness + Fleet + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Hospital Readiness */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">Hospital Readiness</h2>
              <Link href="/dispatcher/hospitals" className="text-xs text-blue-600 hover:underline">
                Network
              </Link>
            </div>
            <div className="space-y-2.5">
              {hospitals.slice(0, 4).map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{h.name}</div>
                    <div className="text-[11px] text-slate-500">
                      ICU: {h.icuBedsAvailable ?? '—'} • ER: {h.emergencyBedsAvailable ?? '—'}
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
              ))}
            </div>
          </div>

          {/* Ambulance Fleet */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">Ambulance Fleet</h2>
              <Link href="/dispatcher/ambulances" className="text-xs text-blue-600 hover:underline">
                Manage
              </Link>
            </div>
            <div className="space-y-2.5">
              {ambulances.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{a.vehicleNumber}</div>
                    <div className="text-[11px] text-slate-500">
                      {a.type} • {a.crewName}
                    </div>
                  </div>
                  <StatusBadge
                    variant={a.status === 'available' ? 'confirmed' : 'warning'}
                    label={a.status.replace(/_/g, ' ').toUpperCase()}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Recent Golden Hour Activity */}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>
            <div className="space-y-3">
              {recentTimeline.length === 0 ? (
                <div className="text-xs text-slate-500">No activity recorded yet.</div>
              ) : (
                recentTimeline.map((ev) => (
                  <div key={ev.id} className="text-xs border-l-2 border-slate-300 pl-3">
                    <div className="font-semibold text-slate-800">
                      {ev.stage.replace(/_/g, ' ').toUpperCase()}
                    </div>
                    <div className="text-slate-600 mt-0.5">{ev.notes}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
