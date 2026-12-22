'use client';

import { useEffect, useState } from 'react';
import { Clock, FileText } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';

export default function ReportsPage() {
  const [incidents, setIncidents] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/incidents')
      .then((r) => r.json())
      .then((d) => setIncidents(d.incidents || []));
  }, []);

  const allLogs = incidents.flatMap((i) => i.auditLogs || []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports & Audit Logs</h1>
          <p className="text-sm text-slate-500">
            Immutable Golden Hour timeline and operational audit trail.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Incident Audit Trail</span>
          </div>
          <div className="divide-y divide-slate-100">
            {allLogs.length === 0 ? (
              <div className="text-xs text-slate-500 py-4">No audit logs yet.</div>
            ) : (
              allLogs.map((log: any) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-900">{log.action}</span> —{' '}
                    <span className="text-slate-600">{log.details}</span>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      By {log.actorName} ({log.actorRole})
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                    <Clock className="w-3 h-3" />
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
