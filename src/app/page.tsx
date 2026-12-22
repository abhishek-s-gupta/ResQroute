import Link from 'next/link';
import {
  ShieldAlert,
  LayoutDashboard,
  Building2,
  Ambulance,
  HeartHandshake,
  ArrowRight,
} from 'lucide-react';

const roles = [
  {
    title: 'Dispatcher Command',
    description: 'Central emergency control center, multi-patient matching, and live fleet map.',
    href: '/dispatcher',
    icon: LayoutDashboard,
    color: 'bg-red-600',
  },
  {
    title: 'Hospital ER Console',
    description: 'Manage ICU/ER bed readiness and Accept or Reject incoming patient pre-alerts.',
    href: '/hospital',
    icon: Building2,
    color: 'bg-emerald-600',
  },
  {
    title: 'Ambulance Crew',
    description: 'Mobile-friendly assignment view, OSRM navigation, GPS simulation, and handover.',
    href: '/ambulance',
    icon: Ambulance,
    color: 'bg-blue-600',
  },
  {
    title: 'Family Tracking',
    description: 'Limited, authorized read-only patient journey tracker (Demo: TRK-ANDHERI-P1).',
    href: '/track/TRK-ANDHERI-P1',
    icon: HeartHandshake,
    color: 'bg-slate-700',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col justify-center items-center p-6">
      <div className="max-w-4xl w-full space-y-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-600 flex items-center justify-center text-white">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">ResQRoute</h1>
            <p className="text-sm text-slate-400">
              Right Patient → Right Hospital → Verified Readiness → Smart Ambulance Routing → Coordinated Handover
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {roles.map((r) => {
            const Icon = r.icon;
            return (
              <Link
                key={r.href}
                href={r.href}
                className="group bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-xl p-5 flex items-start gap-4 transition-colors"
              >
                <div
                  className={`w-10 h-10 rounded-lg ${r.color} flex items-center justify-center text-white shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-white">{r.title}</h2>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{r.description}</p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="text-center text-xs text-slate-500">
          Hackathon Prototype • Uses synthetic Mumbai hospital, ambulance, and patient data.
        </div>
      </div>
    </div>
  );
}
