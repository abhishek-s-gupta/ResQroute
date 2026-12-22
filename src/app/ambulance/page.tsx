'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Ambulance as AmbulanceIcon, ArrowLeft, Navigation, CheckCircle2 } from 'lucide-react';
import { ResQMap, MapMarker, MapRoute } from '@/components/map/ResQMap';
import { StatusBadge } from '@/components/ui/StatusBadge';

const statusSteps = [
  { key: 'en_route_scene', label: 'En Route to Scene' },
  { key: 'at_scene', label: 'Reached Accident Scene' },
  { key: 'patient_picked_up', label: 'Patient Picked Up' },
  { key: 'en_route_hospital', label: 'En Route to Hospital' },
  { key: 'at_hospital', label: 'Arrived at Hospital' },
];

export default function AmbulanceDashboardPage() {
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [selectedAmbId, setSelectedAmbId] = useState<number>(1);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);

  const load = async () => {
    const [aRes, iRes, hRes] = await Promise.all([
      fetch('/api/ambulances'),
      fetch('/api/incidents'),
      fetch('/api/hospitals'),
    ]);
    const ambs = aRes.ok ? (await aRes.json()).ambulances || [] : [];
    const incs = iRes.ok ? (await iRes.json()).incidents || [] : [];
    const hosps = hRes.ok ? (await hRes.json()).hospitals || [] : [];
    setAmbulances(ambs);
    setIncidents(incs);
    setHospitals(hosps);

    const currentAmb = ambs.find((a: any) => a.id === selectedAmbId) || ambs[0];
    if (currentAmb) {
      setSelectedAmbId(currentAmb.id);
      const assignedPatient = incs
        .flatMap((i: any) => i.patients || [])
        .find((p: any) => p.assignedAmbulanceId === currentAmb.id && p.status !== 'handover_completed');

      const destHosp = assignedPatient
        ? hosps.find((h: any) => h.id === assignedPatient.assignedHospitalId)
        : null;

      if (destHosp) {
        const rRes = await fetch('/api/routing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: { lat: currentAmb.currentLat, lng: currentAmb.currentLng },
            to: { lat: destHosp.lat, lng: destHosp.lng },
          }),
        });
        if (rRes.ok) {
          const rData = await rRes.json();
          setRouteCoords(rData.route?.geometry || []);
        }
      } else {
        setRouteCoords([]);
      }
    }
  };

  useEffect(() => {
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('ambulance_updated', load);
    es.addEventListener('reroute_required', load);
    return () => es.close();
  }, [selectedAmbId]);

  const currentAmb = ambulances.find((a) => a.id === selectedAmbId);
  const assignedPatient = incidents
    .flatMap((i) => i.patients || [])
    .find((p) => p.assignedAmbulanceId === selectedAmbId && p.status !== 'handover_completed');
  const destHosp = assignedPatient
    ? hospitals.find((h) => h.id === assignedPatient.assignedHospitalId)
    : null;

  const updateStatus = async (status: string) => {
    await fetch('/api/ambulances', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-resq-role': 'ambulance',
      },
      body: JSON.stringify({ ambulanceId: selectedAmbId, status }),
    });
    await load();
  };

  const completeHandover = async () => {
    if (!assignedPatient) return;
    await fetch('/api/patients', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-resq-role': 'ambulance',
      },
      body: JSON.stringify({ patientId: assignedPatient.id, status: 'handover_completed' }),
    });
    await load();
  };

  const markers: MapMarker[] = [];
  if (currentAmb) {
    markers.push({
      id: `amb-${currentAmb.id}`,
      type: 'ambulance',
      lat: currentAmb.currentLat,
      lng: currentAmb.currentLng,
      title: currentAmb.vehicleNumber,
      statusColor: '#2563eb',
    });
  }
  if (destHosp) {
    markers.push({
      id: `hosp-${destHosp.id}`,
      type: 'hospital',
      lat: destHosp.lat,
      lng: destHosp.lng,
      title: destHosp.name,
      statusColor: '#16a34a',
    });
  }

  const routes: MapRoute[] =
    routeCoords.length > 1
      ? [{ id: 'amb-route', coordinates: routeCoords, color: '#2563eb' }]
      : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-10">
      <header className="h-14 bg-[#0f172a] text-white px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link href="/" className="p-1.5 rounded bg-slate-800 hover:bg-slate-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <AmbulanceIcon className="w-5 h-5 text-blue-400" />
          <span className="font-semibold text-sm">Ambulance Crew</span>
        </div>
        <select
          value={selectedAmbId}
          onChange={(e) => setSelectedAmbId(Number(e.target.value))}
          className="bg-slate-800 border border-slate-700 text-xs rounded px-2.5 py-1 text-white"
        >
          {ambulances.map((a) => (
            <option key={a.id} value={a.id}>
              {a.vehicleNumber}
            </option>
          ))}
        </select>
      </header>

      <main className="max-w-xl mx-auto p-4 space-y-4">
        {currentAmb && (
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-slate-900">{currentAmb.vehicleNumber}</div>
              <div className="text-xs text-slate-500">{currentAmb.crewName}</div>
            </div>
            <StatusBadge
              variant={currentAmb.status === 'available' ? 'confirmed' : 'warning'}
              label={currentAmb.status.replace(/_/g, ' ').toUpperCase()}
            />
          </div>
        )}

        {assignedPatient ? (
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-500 uppercase">Active Assignment</div>
            <div className="text-sm font-bold text-slate-900">{assignedPatient.label}</div>
            {destHosp && (
              <div className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5" />
                Destination: {destHosp.name}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-4 text-xs text-slate-500 text-center">
            No active patient assigned. Standing by for dispatch.
          </div>
        )}

        <ResQMap markers={markers} routes={routes} height="280px" />

        {assignedPatient && (
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 uppercase">
              1-Tap Golden Hour Updates
            </div>
            <div className="grid grid-cols-1 gap-2">
              {statusSteps.map((s) => (
                <button
                  key={s.key}
                  onClick={() => updateStatus(s.key)}
                  className={`py-2.5 px-3 rounded-md text-xs font-medium border text-left transition-colors ${
                    currentAmb?.status === s.key
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {s.label}
                </button>
              ))}
              <button
                onClick={completeHandover}
                className="py-2.5 px-3 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 mt-1"
              >
                <CheckCircle2 className="w-4 h-4" /> Complete Patient Handover
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
