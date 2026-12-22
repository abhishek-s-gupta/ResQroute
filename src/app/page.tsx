'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldPlus,
  Headset,
  Building2,
  Ambulance,
  MapPin,
  ArrowRight,
  Database,
  GitBranch,
  Play,
  Pause,
  Plus,
  Minus,
  AlertTriangle,
} from 'lucide-react';
import { ResQMap, MapMarker, MapRoute } from '@/components/map/ResQMap';

const portalCards = [
  {
    title: 'Dispatcher Command',
    href: '/dispatcher',
    topBorder: 'border-t-4 border-red-500',
    tagClass: 'bg-red-50 text-red-700',
    icon: Headset,
    iconColor: 'text-red-600',
    tag: 'LIVE MAP & FLEET',
    description:
      'Central control center with live Leaflet + OpenStreetMap, active incidents, multi-patient matching, and OSRM routing.',
    buttonLabel: 'Launch Dispatcher →',
    buttonClass: 'bg-red-600 hover:bg-red-700 text-white',
  },
  {
    title: 'Hospital ER Console',
    href: '/hospital',
    topBorder: 'border-t-4 border-emerald-500',
    tagClass: 'bg-emerald-50 text-emerald-700',
    icon: Building2,
    iconColor: 'text-emerald-600',
    tag: 'ICU & BED READINESS',
    description:
      'Live updates for ICU/ER beds and ventilators. Accept or reject incoming patient pre-alerts with documented reasons.',
    buttonLabel: 'Open ER Console →',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  {
    title: 'Ambulance Crew',
    href: '/ambulance',
    topBorder: 'border-t-4 border-blue-500',
    tagClass: 'bg-blue-50 text-blue-700',
    icon: Ambulance,
    iconColor: 'text-blue-600',
    tag: 'MOBILE GPS',
    description:
      'Mobile-friendly view showing assigned patient, OSRM route, simulated GPS tracking, and Golden Hour handover status.',
    buttonLabel: 'Access Crew View →',
    buttonClass: 'bg-blue-600 hover:bg-blue-700 text-white',
  },
  {
    title: 'Family Tracking',
    href: '/track/TRK-ANDHERI-P1',
    topBorder: 'border-t-4 border-slate-800',
    tagClass: 'bg-indigo-50 text-indigo-700',
    icon: MapPin,
    iconColor: 'text-indigo-600',
    tag: 'DEMO: TRK-ANDHERI-P1',
    description:
      'Authorized read-only view showing patient journey milestones, transit status, and destination hospital.',
    buttonLabel: 'Open Tracker →',
    buttonClass: 'bg-slate-900 hover:bg-slate-800 text-white',
  },
];

const routeWaypoints: [number, number][] = [
  [19.1241, 72.8312], // Andheri West Accident Site
  [19.1265, 72.8295],
  [19.1288, 72.8276],
  [19.1313, 72.8253], // Kokilaben Hospital
];

export default function HomePage() {
  const [playing, setPlaying] = useState(true);
  const [stepIndex, setStepIndex] = useState(1);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % routeWaypoints.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [playing]);

  const ambPos = routeWaypoints[stepIndex];
  const etaMins = (4.2 - stepIndex * 1.1).toFixed(1);

  const demoMarkers: MapMarker[] = [
    {
      id: 'inc-demo',
      type: 'incident',
      lat: 19.1241,
      lng: 72.8312,
      title: 'Accident Site • 3 Patients (Andheri West)',
      subtitle: 'Critical Multi-Vehicle Collision',
      statusColor: '#dc2626',
    },
    {
      id: 'hosp-kokilaben',
      type: 'hospital',
      lat: 19.1313,
      lng: 72.8253,
      title: 'Kokilaben Hospital',
      subtitle: '✓ 4 ICU Beds Ready',
      statusColor: '#16a34a',
    },
    {
      id: 'hosp-cooper',
      type: 'hospital',
      lat: 19.1075,
      lng: 72.8369,
      title: 'Cooper Hospital',
      subtitle: '✓ 6 ER Beds Ready',
      statusColor: '#16a34a',
    },
    {
      id: 'amb-01',
      type: 'ambulance',
      lat: ambPos[0],
      lng: ambPos[1],
      title: 'AMB-01 (En Route)',
      subtitle: `Moving • ETA ${etaMins}m • 42 km/h`,
      statusColor: '#2563eb',
    },
  ];

  const demoRoutes: MapRoute[] = [
    {
      id: 'osrm-main',
      coordinates: routeWaypoints,
      color: '#2563eb',
    },
    {
      id: 'osrm-backup',
      coordinates: [
        [19.1241, 72.8312],
        [19.1155, 72.8342],
        [19.1075, 72.8369],
      ],
      color: '#16a34a',
      dashed: true,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-sm">
            <ShieldPlus className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900">
            ResQRoute
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200 rounded-md">
            v1.0 (Mumbai Hackathon)
          </span>
        </div>

        <div className="flex items-center gap-5">
          <div className="hidden md:flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 text-xs rounded-full font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>System Operational • Live Mumbai Network</span>
          </div>
          <nav className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <Link href="/dispatcher/settings" className="hover:text-slate-900">
              Docs
            </Link>
            <Link href="/dispatcher/reports" className="hover:text-slate-900">
              API Reference
            </Link>
            <Link href="/dispatcher" className="hover:text-slate-900">
              Status
            </Link>
          </nav>
        </div>
      </header>

      {/* Split-Screen Main Content */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-7xl w-full mx-auto lg:h-[calc(100vh-104px)]">
        {/* Left Column: Hero & 2x2 Portal Cards */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div>
            <span className="inline-block bg-red-50 text-red-700 border border-red-100 text-[10px] font-bold tracking-wider px-2 py-1 rounded-md uppercase">
              EMERGENCY OPERATIONS PLATFORM
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 mt-2">
              ResQRoute
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Intelligent emergency response &amp; hospital coordination
            </p>
            <div className="bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg text-[11px] text-slate-600 flex items-center gap-1.5 mt-2 font-medium">
              Right Patient → Right Hospital → Verified Readiness → Smart Ambulance Routing → Coordinated Handover
            </div>
          </div>

          {/* 2x2 Grid of Portal Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            {portalCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.href}
                  className={`bg-white border border-slate-200 ${card.topBorder} rounded-xl shadow-sm hover:shadow-md transition-shadow p-3.5 flex flex-col justify-between gap-3`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wide ${card.tagClass}`}
                      >
                        {card.tag}
                      </span>
                      <Icon className={`w-4 h-4 ${card.iconColor} shrink-0`} />
                    </div>
                    <h2 className="text-sm font-bold text-slate-900">{card.title}</h2>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {card.description}
                    </p>
                  </div>

                  <Link
                    href={card.href}
                    className={`w-full font-medium py-1.5 rounded-lg text-center text-xs transition-colors ${card.buttonClass}`}
                  >
                    {card.buttonLabel}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Large Interactive Animated Map */}
        <div className="lg:col-span-7 h-full min-h-[500px] border border-slate-200 bg-white rounded-2xl shadow-sm overflow-hidden relative">
          <ResQMap
            center={[19.1205, 72.8315]}
            zoom={13}
            markers={demoMarkers}
            routes={demoRoutes}
            height="100%"
          />

          {/* Top-Left Glass-morphic Live Simulation Badge */}
          <div className="absolute top-3 left-3 z-[400] bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm rounded-full px-3 py-1.5 flex items-center gap-2 text-xs font-semibold text-slate-800">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600" />
            </span>
            <span>LIVE SIMULATION • Andheri, Mumbai Demo</span>
          </div>

          {/* Top-Right +/- Map Controls */}
          <div className="absolute top-3 right-3 z-[400] flex flex-col bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <button
              type="button"
              aria-label="Zoom in"
              className="p-1.5 text-slate-700 hover:bg-slate-50 border-b border-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              className="p-1.5 text-slate-700 hover:bg-slate-50"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Floating Live Telemetry Card */}
          <div className="absolute top-14 left-3 z-[400] bg-white/95 backdrop-blur border border-slate-200 rounded-xl shadow-sm p-2.5 text-[11px] space-y-1.5 max-w-[240px]">
            <div className="flex items-center gap-1.5 font-semibold text-red-700">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
              Accident Site • 3 Patients (Andheri West)
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-blue-700">
              <Ambulance className="w-3.5 h-3.5" />
              AMB-01 (Moving • ETA {etaMins}m) | 42 km/h
            </div>
            <div className="text-emerald-700 font-medium">
              ✓ Kokilaben: 4 ICU Beds • Pre-alert Ready
            </div>
            <div className="text-emerald-700 font-medium">
              ✓ Cooper: 6 ER Beds Ready
            </div>
          </div>

          {/* Bottom-Left Floating Legend */}
          <div className="absolute bottom-3 left-3 z-[400] bg-white/90 backdrop-blur-md border border-slate-200 rounded-lg shadow-sm px-3 py-1.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-700">
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> Incident
            </span>
            <span className="flex items-center gap-1">
              <Ambulance className="w-3.5 h-3.5 text-blue-600" /> Ambulance
            </span>
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-emerald-600" /> Verified Hospital
            </span>
            <span className="flex items-center gap-1">
              <ArrowRight className="w-3.5 h-3.5 text-blue-600" /> Active Route to Hospital
            </span>
          </div>

          {/* Bottom-Right Playback Control */}
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="absolute bottom-3 right-3 z-[400] bg-slate-900 hover:bg-slate-800 text-white rounded-lg shadow-sm px-3 py-1.5 flex items-center gap-1.5 text-[11px] font-medium transition-colors"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>Playback: Live GPS Sync • 1x</span>
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Hackathon Prototype • Uses synthetic Mumbai hospital, ambulance, and patient data.
          </span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <Database className="w-3.5 h-3.5" /> PostgreSQL
            </span>
            <span className="inline-flex items-center gap-1">
              <GitBranch className="w-3.5 h-3.5" /> GitHub
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
