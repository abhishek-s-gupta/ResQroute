'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, AlertTriangle, ArrowRight, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge, SkeletonCard, EmptyState } from '@/components/ui/StatusBadge';

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('Andheri West, Mumbai');
  const [lat, setLat] = useState('19.1241');
  const [lng, setLng] = useState('72.8312');
  const [severity, setSeverity] = useState<'critical' | 'high' | 'moderate'>('critical');
  const [patients, setPatients] = useState([
    {
      label: 'Patient 1 (Synthetic)',
      triageLevel: 'critical' as const,
      needsIcu: true,
      needsTrauma: true,
      needsNeurosurgery: false,
      needsOrthopedics: false,
      needsVentilator: false,
      notes: '',
    },
  ]);

  const load = async () => {
    try {
      const res = await fetch('/api/incidents');
      if (res.ok) setIncidents((await res.json()).incidents || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addPatientRow = () => {
    setPatients((prev) => [
      ...prev,
      {
        label: `Patient ${prev.length + 1} (Synthetic)`,
        triageLevel: 'critical',
        needsIcu: false,
        needsTrauma: true,
        needsNeurosurgery: false,
        needsOrthopedics: false,
        needsVentilator: false,
        notes: '',
      },
    ]);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          address,
          lat: Number(lat),
          lng: Number(lng),
          severity,
          patients: patients.map((p) => ({
            label: p.label,
            triageLevel: p.triageLevel,
            requirements: {
              needsIcu: p.needsIcu,
              needsTrauma: p.needsTrauma,
              needsNeurosurgery: p.needsNeurosurgery,
              needsOrthopedics: p.needsOrthopedics,
              needsVentilator: p.needsVentilator,
              notes: p.notes,
            },
          })),
        }),
      });
      if (res.ok) {
        setShowForm(false);
        setTitle('');
        setDescription('');
        await load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Emergency Incidents</h1>
            <p className="text-sm text-slate-500">
              Create multi-patient incidents and coordinate independent hospital & ambulance dispatch.
            </p>
          </div>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-md"
          >
            <Plus className="w-4 h-4" />
            New Incident
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-slate-900">Report New Emergency Incident</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Western Express Highway Collision"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="moderate">Moderate</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Latitude</label>
                <input
                  required
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Longitude</label>
                <input
                  required
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
            </div>

            {/* Multi-patient builder */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                  Patient Records ({patients.length})
                </h3>
                <button
                  type="button"
                  onClick={addPatientRow}
                  className="text-xs text-blue-600 font-medium hover:underline"
                >
                  + Add Another Patient
                </button>
              </div>
              {patients.map((p, idx) => (
                <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={p.label}
                      onChange={(e) => {
                        const copy = [...patients];
                        copy[idx].label = e.target.value;
                        setPatients(copy);
                      }}
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded w-1/2"
                    />
                    {patients.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPatients(patients.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-700">
                    {(
                      [
                        ['needsIcu', 'ICU'],
                        ['needsTrauma', 'Trauma'],
                        ['needsNeurosurgery', 'Neurosurgery'],
                        ['needsOrthopedics', 'Orthopedics'],
                        ['needsVentilator', 'Ventilator'],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={p[field]}
                          onChange={(e) => {
                            const copy = [...patients];
                            copy[idx][field] = e.target.checked;
                            setPatients(copy);
                          }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm bg-slate-900 text-white rounded-md hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Incident'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <SkeletonCard rows={4} />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No incidents reported"
            description="Create a new emergency incident to begin coordinating hospitals and ambulances."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {incidents.map((inc) => (
              <div
                key={inc.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-semibold text-slate-900">{inc.title}</h3>
                    <StatusBadge
                      variant={inc.severity === 'critical' ? 'critical' : 'warning'}
                      label={inc.severity.toUpperCase()}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{inc.address}</p>
                  <p className="text-xs text-slate-600 mt-2">{inc.description}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {inc.patients?.length || 0} Patients
                    </div>
                    <div className="text-xs text-slate-500">
                      {new Date(inc.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <Link
                    href={`/dispatcher/incidents/${inc.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-medium rounded-md hover:bg-slate-800"
                  >
                    Coordinate <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
