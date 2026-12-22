'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Ambulance as AmbulanceIcon,
  ArrowLeft,
  Building2,
  CheckCircle2,
  MapPin,
  Phone,
  Play,
  Pause,
} from 'lucide-react';
import { ResQMap, MapMarker, MapRoute } from '@/components/map/ResQMap';

const journeyMilestones = [
  { key: 'en_route_scene', short: 'Dispatched', nextLabel: 'Mark On Scene →', nextKey: 'at_scene' },
  { key: 'at_scene', short: 'On Scene', nextLabel: 'Mark Patient Picked Up →', nextKey: 'patient_picked_up' },
  { key: 'patient_picked_up', short: 'Patient Picked', nextLabel: 'Start Route to Hospital →', nextKey: 'en_route_hospital' },
  { key: 'en_route_hospital', short: 'To Hospital', nextLabel: 'Mark Arrived at Hospital →', nextKey: 'at_hospital' },
  { key: 'at_hospital', short: 'Handover', nextLabel: 'Complete Handover ✓', nextKey: 'handover_completed' },
];

const DEMO_DEPOT: [number, number] = [19.1197, 72.8464];
const DEMO_HOSPITAL: [number, number] = [19.1311, 72.825];

export default function AmbulanceDashboardPage() {
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [selectedAmbId, setSelectedAmbId] = useState<number>(1);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);
  const [etaMins, setEtaMins] = useState<number>(4.2);
  const [distanceKm, setDistanceKm] = useState<number>(1.8);
  const [simulatingGps, setSimulatingGps] = useState(false);
  const [simIndex, setSimIndex] = useState(0);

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
    const ambStart: [number, number] = currentAmb
      ? [currentAmb.currentLat, currentAmb.currentLng]
      : DEMO_DEPOT;

    const assignedPatient = incs
      .flatMap((i: any) => i.patients || [])
      .find(
        (p: any) =>
          currentAmb &&
          p.assignedAmbulanceId === currentAmb.id &&
          p.status !== 'handover_completed'
      );

    const destHosp = assignedPatient
      ? hosps.find((h: any) => h.id === assignedPatient.assignedHospitalId)
      : null;

    const destCoords: [number, number] = destHosp
      ? [destHosp.lat, destHosp.lng]
      : DEMO_HOSPITAL;

    const rRes = await fetch('/api/routing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: { lat: ambStart[0], lng: ambStart[1] },
        to: { lat: destCoords[0], lng: destCoords[1] },
      }),
    });
    if (rRes.ok) {
      const rData = await rRes.json();
      setRouteCoords(rData.route?.geometry || [ambStart, destCoords]);
      if (rData.route?.durationMinutes) setEtaMins(rData.route.durationMinutes);
      if (rData.route?.distanceKm) setDistanceKm(rData.route.distanceKm);
    }
  };

  useEffect(() => {
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('ambulance_updated', load);
    es.addEventListener('reroute_required', load);
    return () => es.close();
  }, [selectedAmbId]);

  // Smooth step-by-step GPS simulation along the fetched OSRM route
  useEffect(() => {
    if (!simulatingGps || routeCoords.length < 2) return;
    const timer = setInterval(() => {
      setSimIndex((prev) => {
        const next = prev + Math.max(1, Math.floor(routeCoords.length / 12));
        if (next >= routeCoords.length - 1) {
          setSimulatingGps(false);
          return routeCoords.length - 1;
        }
        return next;
      });
    }, 900);
    return () => clearInterval(timer);
  }, [simulatingGps, routeCoords]);

  const currentAmb = ambulances.find((a) => a.id === selectedAmbId);
  const assignedPatient = incidents
    .flatMap((i) =>
      (i.patients || []).map((p: any) => ({
        ...p,
        incidentTitle: i.title,
        incidentLat: i.lat,
        incidentLng: i.lng,
      }))
    )
    .find(
      (p) =>
        p.assignedAmbulanceId === selectedAmbId &&
        p.status !== 'handover_completed'
    );
  const destHosp = assignedPatient
    ? hospitals.find((h) => h.id === assignedPatient.assignedHospitalId)
    : null;

  const progress =
    routeCoords.length > 1 ? simIndex / (routeCoords.length - 1) : 0;
  const liveEta = Math.max(0.2, Number((etaMins * (1 - progress)).toFixed(1)));
  const liveDist = Math.max(0.1, Number((distanceKm * (1 - progress)).toFixed(1)));

  const ambLat =
    simulatingGps && routeCoords[simIndex]
      ? routeCoords[simIndex][0]
      : currentAmb?.currentLat ?? DEMO_DEPOT[0];
  const ambLng =
    simulatingGps && routeCoords[simIndex]
      ? routeCoords[simIndex][1]
      : currentAmb?.currentLng ?? DEMO_DEPOT[1];

  const currentStepIdx = Math.max(
    0,
    journeyMilestones.findIndex((m) => m.key === currentAmb?.status)
  );
  const currentMilestone = journeyMilestones[currentStepIdx] || journeyMilestones[0];

  const handleNextStep = async () => {
    if (!assignedPatient) return;
    if (currentMilestone.nextKey === 'handover_completed') {
      await fetch('/api/patients', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-resq-role': 'ambulance' },
        body: JSON.stringify({
          patientId: assignedPatient.id,
          status: 'handover_completed',
        }),
      });
    } else {
      await fetch('/api/ambulances', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-resq-role': 'ambulance' },
        body: JSON.stringify({
          ambulanceId: selectedAmbId,
          status: currentMilestone.nextKey,
        }),
      });
    }
    await load();
  };

  const markers: MapMarker[] = [
    {
      id: `amb-${selectedAmbId}`,
      type: 'ambulance',
      lat: ambLat,
      lng: ambLng,
      title: currentAmb?.vehicleNumber || 'MH-02-RESQ-101',
      statusColor: '#2563EB',
    },
    {
      id: 'hosp-dest',
      type: 'hospital',
      lat: destHosp?.lat ?? DEMO_HOSPITAL[0],
      lng: destHosp?.lng ?? DEMO_HOSPITAL[1],
      title: destHosp
        ? `${destHosp.name.split(' ')[0]} • ${liveDist} km`
        : `Kokilaben Hospital • ${liveDist} km`,
      statusColor: '#059669',
    },
  ];

  if (assignedPatient?.incidentLat) {
    markers.push({
      id: 'inc-active',
      type: 'incident',
      lat: assignedPatient.incidentLat,
      lng: assignedPatient.incidentLng,
      title: 'Andheri Accident Site',
      statusColor: '#DC2626',
    });
  }

  const routes: MapRoute[] =
    routeCoords.length > 1
      ? [{ id: 'amb-route', coordinates: routeCoords, color: '#2563EB' }]
      : [];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-8">
      {/* 2. Clean Light-Mode Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center">
            <AmbulanceIcon className="w-4 h-4" />
          </div>
          <div>
            <select
              value={selectedAmbId}
              onChange={(e) => {
                setSelectedAmbId(Number(e.target.value));
                setSimIndex(0);
                setSimulatingGps(false);
              }}
              className="font-bold text-sm text-[#0F172A] bg-transparent focus:outline-none cursor-pointer"
            >
              {ambulances.length === 0 ? (
                <option value={1}>MH-02-RESQ-101</option>
              ) : (
                ambulances.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.vehicleNumber}
                  </option>
                ))
              )}
            </select>
            <div className="text-[11px] text-slate-500">
              {currentAmb?.type || 'ALS'} • Crew View
            </div>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            {simulatingGps
              ? 'EN ROUTE'
              : currentAmb?.status === 'available' || !currentAmb
                ? 'AVAILABLE • STANDING BY'
                : currentAmb.status.replace(/_/g, ' ').toUpperCase()}
          </span>
        </div>
      </header>

      <main className="max-w-xl mx-auto p-4 space-y-4">
        {/* 3. Functional Map, Live OSRM Routing & GPS Simulation */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm relative">
          <ResQMap
            markers={markers}
            routes={routes}
            height="270px"
            tileUrl="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur border border-slate-200 rounded-full px-2.5 py-1 text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>GPS Connected • Andheri West</span>
          </div>

          <div className="absolute bottom-3 left-3 right-3 z-[400] bg-white/95 backdrop-blur border border-slate-200 rounded-xl px-3 py-2 shadow-sm flex items-center justify-between gap-2 text-xs">
            <div className="font-semibold text-slate-800">
              ETA: {liveEta} min • {liveDist} km left • 42 km/h
            </div>
            <button
              type="button"
              onClick={() => {
                if (simIndex >= routeCoords.length - 1) setSimIndex(0);
                setSimulatingGps((s) => !s);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                simulatingGps
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {simulatingGps ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{simulatingGps ? 'Pause GPS' : 'Simulate GPS'}</span>
            </button>
          </div>
        </div>

        {/* 4. Standing By / Active Assignment Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          {assignedPatient ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold">
                  {assignedPatient.triageLevel.toUpperCase()} • P1
                </span>
                <span className="text-xs font-semibold text-slate-700 truncate">
                  {assignedPatient.incidentTitle}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700">
                <div className="font-bold text-[#0F172A]">{assignedPatient.label}</div>
                {assignedPatient.requirements?.notes && (
                  <div className="mt-1 text-slate-600">
                    {assignedPatient.requirements.notes}
                  </div>
                )}
              </div>

              {destHosp && (
                <div className="flex items-start justify-between gap-2 pt-1">
                  <div className="flex items-start gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0F172A]">
                        {destHosp.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {assignedPatient.requirements?.needsIcu ? '1 ICU Bed' : '1 ER Bed'}
                        {assignedPatient.requirements?.needsVentilator ? ' • 1 Ventilator' : ''}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold shrink-0">
                    ✓ Pre-Alert {assignedPatient.preAlertStatus === 'accepted' ? 'Accepted' : 'Pending'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center space-y-2.5">
              <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <AmbulanceIcon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Standing By for Dispatch
              </h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No active patient assigned to {currentAmb?.vehicleNumber || 'MH-02-RESQ-101'} right now. Waiting for Dispatcher Command.
              </p>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                Base: Andheri West Depot • Crew: {currentAmb?.crewName || 'R. Deshmukh & Dr. S. Kulkarni'} • Equipped: {currentAmb?.type || 'ALS'} • Status: Ready
              </div>
            </div>
          )}
        </div>

        {/* 5. 1-Tap Golden Hour Status Stepper & Actions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-1">
            {journeyMilestones.map((m, idx) => {
              const done = assignedPatient ? idx <= currentStepIdx : false;
              return (
                <div key={m.key} className="flex-1 flex flex-col items-center text-center">
                  <div
                    className={`w-full h-1.5 rounded-full mb-1.5 ${
                      done ? 'bg-blue-600' : 'bg-slate-200'
                    }`}
                  />
                  <span
                    className={`text-[10px] font-medium ${
                      done ? 'text-blue-700 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {m.short}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!assignedPatient}
            onClick={handleNextStep}
            className={`w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-colors flex items-center justify-center gap-2 ${
              !assignedPatient
                ? 'bg-blue-300 cursor-not-allowed'
                : currentMilestone.nextKey === 'handover_completed'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {assignedPatient && currentMilestone.nextKey === 'handover_completed' && (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>
              {assignedPatient ? currentMilestone.nextLabel : 'Standing By • Awaiting Dispatch'}
            </span>
          </button>

          <div className="flex items-center justify-center gap-5 text-xs font-medium text-slate-500 pt-1">
            <Link
              href="/dispatcher/tracking"
              className="inline-flex items-center gap-1 hover:text-slate-800"
            >
              <MapPin className="w-3.5 h-3.5" /> Base Location
            </Link>
            <a
              href="tel:+912242696969"
              className="inline-flex items-center gap-1 hover:text-slate-800"
            >
              <Phone className="w-3.5 h-3.5" /> Call Dispatch Control
            </a>
            <a
              href="tel:+912242696969"
              className="inline-flex items-center gap-1 hover:text-slate-800"
            >
              <Phone className="w-3.5 h-3.5" /> Call ER Desk
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
