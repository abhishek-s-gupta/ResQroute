import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, hospitals, patients } from '@/db';
import { getSessionUser, requireRole } from '@/lib/auth';
import { broadcastEvent } from '@/lib/events';
import { createNotification, recordAuditLog } from '@/services/timeline';
import { getHospitalConfidence } from '@/services/matching';

const updateHospitalSchema = z.object({
  hospitalId: z.number(),
  icuBedsAvailable: z.number().nullable().optional(),
  emergencyBedsAvailable: z.number().nullable().optional(),
  ventilatorsAvailable: z.number().nullable().optional(),
  hasTrauma: z.boolean().optional(),
  hasNeurosurgery: z.boolean().optional(),
  hasOrthopedics: z.boolean().optional(),
  resourceStatus: z.enum(['available', 'unavailable', 'stale', 'unknown']).optional(),
});

export async function GET() {
  try {
    const all = await db.select().from(hospitals);
    const enriched = all.map((h) => ({
      ...h,
      confidence: getHospitalConfidence(h),
    }));
    return NextResponse.json({ hospitals: enriched });
  } catch (err) {
    console.error('GET /api/hospitals error:', err);
    return NextResponse.json({ error: 'Failed to load hospitals' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = getSessionUser(req);
  if (!requireRole(user, ['hospital', 'dispatcher'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = updateHospitalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { hospitalId, ...updates } = parsed.data;
    const [updated] = await db
      .update(hospitals)
      .set({
        ...updates,
        lastUpdatedAt: new Date(),
      })
      .where(eq(hospitals.id, hospitalId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Hospital not found' }, { status: 404 });
    }

    // Dynamic Backup Hospital Detection: check if any active patients assigned to this hospital now lack required resources
    const assignedPatients = await db
      .select()
      .from(patients)
      .where(eq(patients.assignedHospitalId, hospitalId));

    for (const p of assignedPatients) {
      if (p.status === 'handover_completed') continue;
      const reqs = p.requirements;
      const missingIcu = reqs.needsIcu && (updated.icuBedsAvailable ?? 0) < 1;
      const missingVent = reqs.needsVentilator && (updated.ventilatorsAvailable ?? 0) < 1;
      const statusBad = updated.resourceStatus === 'unavailable';

      if (missingIcu || missingVent || statusBad) {
        const reason = statusBad
          ? `${updated.name} marked resources unavailable`
          : missingIcu
            ? `${updated.name} reported 0 ICU beds available`
            : `${updated.name} reported 0 ventilators available`;

        await db
          .update(patients)
          .set({ rerouteRequired: true, rerouteReason: reason })
          .where(eq(patients.id, p.id));

        await createNotification({
          targetRole: 'dispatcher',
          title: 'Reroute Required: Resource Unavailable',
          message: `${p.label} — ${reason}. Review backup hospitals.`,
          severity: 'critical',
        });

        await recordAuditLog({
          incidentId: p.incidentId,
          actorName: user.name,
          actorRole: user.role,
          action: 'REROUTE_TRIGGERED',
          details: `${p.label}: ${reason}`,
        });

        broadcastEvent('reroute_required', { patientId: p.id, reason });
      }
    }

    broadcastEvent('hospital_updated', updated);
    return NextResponse.json({ hospital: { ...updated, confidence: getHospitalConfidence(updated) } });
  } catch (err) {
    console.error('PATCH /api/hospitals error:', err);
    return NextResponse.json({ error: 'Failed to update hospital' }, { status: 500 });
  }
}
