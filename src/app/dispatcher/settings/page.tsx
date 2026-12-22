'use client';

import { AppShell } from '@/components/layout/AppShell';
import { ShieldCheck } from 'lucide-react';

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-xl font-bold text-slate-900">System Settings & Safety</h1>
          <p className="text-sm text-slate-500">
            Platform configuration, language preferences, and clinical safety guardrails.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Active Product Safety Guardrails</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-5">
            <li>No automated clinical diagnosis; medical requirements are entered by authorized personnel.</li>
            <li>Stale (&gt;30 min) or unknown hospital resources are never treated as available.</li>
            <li>Ambulances are never automatically redirected without authorized dispatcher confirmation.</li>
            <li>All Mumbai hospital, ambulance, and patient records are synthetic demo data.</li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
