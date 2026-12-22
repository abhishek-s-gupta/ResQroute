import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { desc, eq } from 'drizzle-orm';
import { db, incidents, patients, timelineEvents, auditLogs } from '@/db';
import { getSessionUser, requireRole } from '@/lib/auth';
import { broadcastEvent } from '@/lib/events';
import { createNotification, recordAuditLog, recordTimelineEvent } from '@/services/timeline';

const patientInputSchema = z.object({
  label: z.string().min(2),
  triageLevel: z.enum(['critical', 'urgent', 'stable']).default('critical'),
  requirements: z.object({
    needsIcu: z.boolean().default(false),
    needsTrauma: z.boolean().default(true),
    needsNeurosurgery: z.boolean().default(false),
    needsOrthopedics: z.boolean().default(false),
    needsVentilator: z.boolean().default(false),
    notes: z.string().optional(),
  }),
});

const createIncidentSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(5),
  address: z.string().min(3),
  lat: z.number(),
  lng: z.number(),
  severity: z.enum(['critical', 'high', 'moderate']).default('critical'),
  patients: z.array(patientInputSchema).min(1),
});

export async function GET() {
  try {
    const allIncidents = await db.select().from(incidents).orderBy(desc(incidents.createdAt));
    const allPatients = await db.select().from(patients);
    const allTimeline = await db.select().from(timelineEvents).orderBy(timelineEvents.timestamp);
    const allLogs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt));

    const enriched = allIncidents.map((inc) => ({
      ...inc,
      patients: allPatients.filter((p) => p.incidentId === inc.id),
      timeline: allTimeline.filter((t) => t.incidentId === inc.id),
      auditLogs: allLogs.filter((l) => l.incidentId === inc.id),
    }));

    return NextResponse.json({ incidents: enriched });
  } catch (err) {
    console.error('GET /api/incidents error:', err);
    return NextResponse.json({ error: 'Failed to load incidents' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = getSessionUser(req);
  if (!requireRole(user, ['dispatcher'])) {
    return NextResponse.json({ error: 'Forbidden: Dispatcher role required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createIncidentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { title, description, address, lat, lng, severity, patients: patientList } = parsed.data;

    const [created] = await db
      .insert(incidents)
      .values({ title, description, address, lat, lng, severity, status: 'active' })
      .returning();

    const createdPatients = await db
      .insert(patients)
      .values(
        patientList.map((p, idx) => ({
          incidentId: created.id,
          label: p.label,
          triageLevel: p.triageLevel,
          requirements: p.requirements,
          familyTrackingToken: `TRK-${created.id}-P${idx + 1}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          status: 'awaiting_dispatch',
        }))
      )
      .returning();

    await recordTimelineEvent({
      incidentId: created.id,
      stage: 'emergency_reported',
      actorName: user.name,
      notes: `Incident reported at ${address} with ${createdPatients.length} patient(s).`,
    });

    await recordAuditLog({
      incidentId: created.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'INCIDENT_CREATED',
      details: `Created "${title}" with ${createdPatients.length} patient records.`,
    });

    await createNotification({
      targetRole: 'dispatcher',
      title: `New ${severity.toUpperCase()} Incident`,
      message: `${title} — ${createdPatients.length} patient(s) awaiting dispatch.`,
      severity: severity === 'critical' ? 'critical' : 'warning',
    });

    broadcastEvent('incident_created', { incident: created, patients: createdPatients });

    return NextResponse.json({ incident: { ...created, patients: createdPatients } }, { status: 201 });
  } catch (err) {
    console.error('POST /api/incidents error:', err);
    return NextResponse.json({ error: 'Failed to create incident' }, { status: 500 });
  }
}
