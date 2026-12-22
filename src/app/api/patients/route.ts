import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, ambulances, patients } from '@/db';
import { getSessionUser, requireRole } from '@/lib/auth';
import { broadcastEvent } from '@/lib/events';
import { createNotification, recordAuditLog, recordTimelineEvent } from '@/services/timeline';

const updatePatientSchema = z.object({
  patientId: z.number(),
  status: z
    .enum([
      'awaiting_dispatch',
      'ambulance_assigned',
      'at_scene',
      'picked_up',
      'en_route_hospital',
      'at_hospital',
      'handover_completed',
    ])
    .optional(),
});

export async function PATCH(req: NextRequest) {
  const user = getSessionUser(req);
  if (!requireRole(user, ['dispatcher', 'hospital', 'ambulance'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = updatePatientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { patientId, status } = parsed.data;
    const [updated] = await db
      .update(patients)
      .set({ status })
      .where(eq(patients.id, patientId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    if (status === 'handover_completed') {
      // Free up the assigned ambulance
      if (updated.assignedAmbulanceId) {
        await db
          .update(ambulances)
          .set({ status: 'available' })
          .where(eq(ambulances.id, updated.assignedAmbulanceId));
      }

      await recordTimelineEvent({
        incidentId: updated.incidentId,
        patientId: updated.id,
        stage: 'handover_completed',
        actorName: user.name,
        notes: `Patient handover completed for ${updated.label}.`,
      });

      await recordAuditLog({
        incidentId: updated.incidentId,
        actorName: user.name,
        actorRole: user.role,
        action: 'HANDOVER_COMPLETED',
        details: `Handover completed for ${updated.label}.`,
      });

      await createNotification({
        targetRole: 'dispatcher',
        title: 'Handover Completed',
        message: `${updated.label} safely handed over at receiving hospital.`,
        severity: 'success',
      });
    }

    broadcastEvent('patient_updated', updated);
    return NextResponse.json({ patient: updated });
  } catch (err) {
    console.error('PATCH /api/patients error:', err);
    return NextResponse.json({ error: 'Failed to update patient' }, { status: 500 });
  }
}
