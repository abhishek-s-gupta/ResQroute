import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, ambulances, patients } from '@/db';
import { getSessionUser, requireRole } from '@/lib/auth';
import { broadcastEvent } from '@/lib/events';
import { recordAuditLog, recordTimelineEvent, GoldenHourStage } from '@/services/timeline';

const updateAmbulanceSchema = z.object({
  ambulanceId: z.number(),
  status: z
    .enum([
      'available',
      'assigned',
      'en_route_scene',
      'at_scene',
      'patient_picked_up',
      'en_route_hospital',
      'at_hospital',
    ])
    .optional(),
  currentLat: z.number().optional(),
  currentLng: z.number().optional(),
  assignToPatientId: z.number().optional(),
});

export async function GET() {
  try {
    const all = await db.select().from(ambulances);
    return NextResponse.json({ ambulances: all });
  } catch (err) {
    console.error('GET /api/ambulances error:', err);
    return NextResponse.json({ error: 'Failed to load ambulances' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = getSessionUser(req);
  if (!requireRole(user, ['dispatcher', 'ambulance'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = updateAmbulanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { ambulanceId, assignToPatientId, ...updates } = parsed.data;

    // If assigning to a patient
    if (assignToPatientId) {
      const [patient] = await db
        .select()
        .from(patients)
        .where(eq(patients.id, assignToPatientId));

      if (!patient) {
        return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
      }

      await db
        .update(patients)
        .set({ assignedAmbulanceId: ambulanceId, status: 'ambulance_assigned' })
        .where(eq(patients.id, assignToPatientId));

      const [updatedAmb] = await db
        .update(ambulances)
        .set({ status: 'en_route_scene', lastGpsUpdate: new Date() })
        .where(eq(ambulances.id, ambulanceId))
        .returning();

      await recordTimelineEvent({
        incidentId: patient.incidentId,
        patientId: patient.id,
        stage: 'ambulance_assigned',
        actorName: user.name,
        notes: `Ambulance ${updatedAmb.vehicleNumber} assigned to ${patient.label}.`,
      });

      await recordAuditLog({
        incidentId: patient.incidentId,
        actorName: user.name,
        actorRole: user.role,
        action: 'AMBULANCE_ASSIGNED',
        details: `Assigned ${updatedAmb.vehicleNumber} to ${patient.label}.`,
      });

      broadcastEvent('ambulance_updated', updatedAmb);
      return NextResponse.json({ ambulance: updatedAmb });
    }

    // Standard GPS or status update
    const [updatedAmb] = await db
      .update(ambulances)
      .set({
        ...updates,
        lastGpsUpdate: new Date(),
      })
      .where(eq(ambulances.id, ambulanceId))
      .returning();

    if (!updatedAmb) {
      return NextResponse.json({ error: 'Ambulance not found' }, { status: 404 });
    }

    // Sync patient status & Golden Hour timeline if status changed
    if (updates.status) {
      const linkedPatients = await db
        .select()
        .from(patients)
        .where(eq(patients.assignedAmbulanceId, ambulanceId));

      const stageMap: Record<string, { patientStatus: string; stage: GoldenHourStage }> = {
        at_scene: { patientStatus: 'at_scene', stage: 'ambulance_at_scene' },
        patient_picked_up: { patientStatus: 'picked_up', stage: 'patient_picked_up' },
        en_route_hospital: { patientStatus: 'en_route_hospital', stage: 'patient_picked_up' },
        at_hospital: { patientStatus: 'at_hospital', stage: 'ambulance_at_hospital' },
      };

      const mapped = stageMap[updates.status];
      for (const p of linkedPatients) {
        if (p.status === 'handover_completed') continue;
        if (mapped) {
          await db
            .update(patients)
            .set({ status: mapped.patientStatus })
            .where(eq(patients.id, p.id));
          await recordTimelineEvent({
            incidentId: p.incidentId,
            patientId: p.id,
            stage: mapped.stage,
            actorName: user.name,
            notes: `${updatedAmb.vehicleNumber} status: ${updates.status.replace(/_/g, ' ')}.`,
          });
        }
      }
    }

    broadcastEvent('ambulance_updated', updatedAmb);
    return NextResponse.json({ ambulance: updatedAmb });
  } catch (err) {
    console.error('PATCH /api/ambulances error:', err);
    return NextResponse.json({ error: 'Failed to update ambulance' }, { status: 500 });
  }
}
