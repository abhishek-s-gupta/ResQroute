'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  AlertTriangle,
  Users,
  Building2,
  Ambulance,
  Navigation,
  Clock,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { Locale, t } from '@/lib/i18n';

const navItems = [
  { href: '/dispatcher', key: 'overview', icon: LayoutDashboard },
  { href: '/dispatcher/incidents', key: 'incidents', icon: AlertTriangle },
  { href: '/dispatcher/patients', key: 'patients', icon: Users },
  { href: '/dispatcher/hospitals', key: 'hospitals', icon: Building2 },
  { href: '/dispatcher/ambulances', key: 'ambulances', icon: Ambulance },
  { href: '/dispatcher/tracking', key: 'tracking', icon: Navigation },
  { href: '/dispatcher/reports', key: 'reports', icon: Clock },
  { href: '/dispatcher/settings', key: 'settings', icon: Settings },
];

export function Sidebar({ locale }: { locale: Locale }) {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-[#0f172a] text-slate-200 flex flex-col shrink-0 border-r border-slate-800">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800">
        <div className="w-8 h-8 rounded-md bg-red-600 flex items-center justify-center text-white">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div>
          <div className="font-semibold text-white tracking-tight text-base leading-none">
            ResQRoute
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Emergency Command</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/dispatcher'
              ? pathname === '/dispatcher'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                active
                  ? 'bg-slate-800 text-white border-l-2 border-red-500'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-red-400' : 'text-slate-400'}`} />
              <span>{t(locale, item.key)}</span>
            </Link>
          );
        })}
      </nav>

      {/* Synthetic Data Notice */}
      <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400">
        <div className="font-medium text-slate-300">Simulation Mode</div>
        <div className="mt-0.5">Synthetic Mumbai hospital, ambulance & patient data.</div>
      </div>
    </aside>
  );
}
