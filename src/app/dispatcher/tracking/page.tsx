'use client';

import { useEffect, useState } from 'react';
import { Navigation, Play } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { ResQMap, MapMarker, MapRoute } from '@/components/map/ResQMap';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function LiveTrackingPage() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [routes, setRoutes] = useState<MapRoute[]>([]);

  const load = async () => {
    const [incRes, hospRes, ambRes] = await Promise.all([
      fetch('/api/incidents'),
      fetch('/api/hospitals'),
      fetch('/api/ambulances'),
    ]);
    const incs = incRes.ok ? (await incRes.json()).incidents || [] : [];
    const hosps = hospRes.ok ? (await hospRes.json()).hospitals || [] : [];
    const ambs = ambRes.ok ? (await ambRes.json()).ambulances || [] : [];
    setIncidents(incs);
    setHospitals(hosps);
    setAmbulances(ambs);

    // Calculate OSRM routes for assigned ambulances
    const newRoutes: MapRoute[] = [];
    for (const inc of incs) {
      for (const p of inc.patients || []) {
        if (p.assignedAmbulanceId && p.assignedHospitalId) {
          const amb = ambs.find((a: any) => a.id === p.assignedAmbulanceId);
          const hosp = hosps.find((h: any) => h.id === p.assignedHospitalId);
          if (amb && hosp) {
            const rRes = await fetch('/api/routing', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                from: { lat: amb.currentLat, lng: amb.currentLng },
                to: { lat: hosp.lat, lng: hosp.lng },
                withAlternatives: true,
              }),
            });
            if (rRes.ok) {
              const rData = await rRes.json();
              if (rData.route?.geometry) {
                newRoutes.push({
                  id: `route-${p.id}`,
                  coordinates: rData.route.geometry,
                  color: '#2563eb',
                });
              }
            }
          }
        }
      }
    }
    setRoutes(newRoutes);
  };

  useEffect(() => {
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('ambulance_updated', load);
    return () => es.close();
  }, []);

  const simulateStep = async (amb: any) => {
    // Move ambulance slightly toward Andheri/Juhu
    await fetch('/api/ambulances', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ambulanceId: amb.id,
        currentLat: amb.currentLat + 0.0025,
        currentLng: amb.currentLng - 0.0018,
      }),
    });
    await load();
  };

  const markers: MapMarker[] = [
    ...incidents.map((i) => ({
      id: `inc-${i.id}`,
      type: 'incident' as const,
      lat: i.lat,
      lng: i.lng,
      title: i.title,
      statusColor: '#dc2626',
    })),
    ...hospitals.map((h) => ({
      id: `hosp-${h.id}`,
      type: 'hospital' as const,
      lat: h.lat,
      lng: h.lng,
      title: h.name,
      statusColor: '#16a34a',
    })),
    ...ambulances.map((a) => ({
      id: `amb-${a.id}`,
      type: 'ambulance' as const,
      lat: a.currentLat,
      lng: a.currentLng,
      title: a.vehicleNumber,
      subtitle: a.status.replace(/_/g, ' '),
      statusColor: '#2563eb',
    })),
  ];

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Live GPS Fleet Tracking</h1>
            <p className="text-sm text-slate-500">
              OSRM road routing and simulated ambulance GPS movement across Mumbai.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Navigation className="w-4 h-4 text-blue-600" />
            <span>OSRM + OpenStreetMap</span>
          </div>
        </div>

        <ResQMap markers={markers} routes={routes} height="480px" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {ambulances.map((a) => (
            <div
              key={a.id}
              className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-slate-900">{a.vehicleNumber}</div>
                <StatusBadge
                  variant={a.status === 'available' ? 'confirmed' : 'warning'}
                  label={a.status.replace(/_/g, ' ').toUpperCase()}
                />
              </div>
              <button
                onClick={() => simulateStep(a)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 text-white text-[11px] rounded hover:bg-slate-800"
              >
                <Play className="w-3 h-3" /> Step GPS
              </button>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
