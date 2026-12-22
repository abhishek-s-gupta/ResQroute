'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge, SkeletonCard, EmptyState } from '@/components/ui/StatusBadge';

export default function PatientsPage() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/incidents')
      .then((r) => r.json())
      .then((d) => setIncidents(d.incidents || []))
      .finally(() => setLoading(false));
  }, []);

  const allPatients = incidents.flatMap((inc) =>
    (inc.patients || []).map((p: any) => ({ ...p, incidentTitle: inc.title }))
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Patients</h1>
          <p className="text-sm text-slate-500">
            All synthetic patient records across active and past emergency incidents.
          </p>
        </div>

        {loading ? (
          <SkeletonCard rows={4} />
        ) : allPatients.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No patients recorded"
            description="Patients appear here when an emergency incident is created."
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Incident</th>
                  <th className="px-4 py-3">Triage</th>
                  <th className="px-4 py-3">Pre-Alert</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allPatients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{p.label}</td>
                    <td className="px-4 py-3 text-slate-600">{p.incidentTitle}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        variant={p.triageLevel === 'critical' ? 'critical' : 'warning'}
                        label={p.triageLevel.toUpperCase()}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        variant={
                          p.preAlertStatus === 'accepted'
                            ? 'confirmed'
                            : p.preAlertStatus === 'rejected'
                              ? 'critical'
                              : 'neutral'
                        }
                        label={p.preAlertStatus.toUpperCase()}
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {p.status.replace(/_/g, ' ').toUpperCase()}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dispatcher/incidents/${p.incidentId}`}
                        className="inline-flex items-center gap-1 text-blue-600 font-medium hover:underline"
                      >
                        Open <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
