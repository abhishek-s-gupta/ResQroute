import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, hospitals, patients } from '@/db';
import { getSessionUser, requireRole } from '@/lib/auth';
import { broadcastEvent } from '@/lib/events';
import { createNotification, recordAuditLog, recordTimelineEvent } from '@/services/timeline';

const sendPreAlertSchema = z.object({
  patientId: z.number(),
  hospitalId: z.number(),
});

const respondPreAlertSchema = z.object({
  patientId: z.number(),
  action: z.enum(['accept', 'reject']),
  rejectionReason: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const user = getSessionUser(req);
  if (!requireRole(user, ['dispatcher'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = sendPreAlertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { patientId, hospitalId } = parsed.data;

    const [hospital] = await db.select().from(hospitals).where(eq(hospitals.id, hospitalId));
    if (!hospital) {
      return NextResponse.json({ error: 'Hospital not found' }, { status: 404 });
    }

    const [updatedPatient] = await db
      .update(patients)
      .set({
        assignedHospitalId: hospitalId,
        preAlertStatus: 'pending',
        rejectionReason: null,
        rerouteRequired: false,
        rerouteReason: null,
      })
      .where(eq(patients.id, patientId))
      .returning();

    if (!updatedPatient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    await recordTimelineEvent({
      incidentId: updatedPatient.incidentId,
      patientId: updatedPatient.id,
      stage: 'hospital_pre_alert_sent',
      actorName: user.name,
      notes: `Pre-alert sent to ${hospital.name} for ${updatedPatient.label}.`,
    });

    await recordAuditLog({
      incidentId: updatedPatient.incidentId,
      actorName: user.name,
      actorRole: user.role,
      action: 'PRE_ALERT_SENT',
      details: `Sent pre-alert to ${hospital.name} for ${updatedPatient.label}.`,
    });

    await createNotification({
      targetRole: 'hospital',
      targetHospitalId: hospitalId,
      title: 'Incoming Patient Pre-Alert',
      message: `${updatedPatient.label} (${updatedPatient.triageLevel.toUpperCase()}) requires confirmation.`,
      severity: 'warning',
    });

    broadcastEvent('pre_alert_updated', updatedPatient);
    return NextResponse.json({ patient: updatedPatient });
  } catch (err) {
    console.error('POST /api/pre-alerts error:', err);
    return NextResponse.json({ error: 'Failed to send pre-alert' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = getSessionUser(req);
  if (!requireRole(user, ['hospital', 'dispatcher'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = respondPreAlertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { patientId, action, rejectionReason } = parsed.data;
    if (action === 'reject' && (!rejectionReason || rejectionReason.trim().length < 3)) {
      return NextResponse.json(
        { error: 'A rejection reason (min 3 characters) is required' },
        { status: 400 }
      );
    }

    const [updatedPatient] = await db
      .update(patients)
      .set({
        preAlertStatus: action === 'accept' ? 'accepted' : 'rejected',
        rejectionReason: action === 'reject' ? rejectionReason?.trim() : null,
      })
      .where(eq(patients.id, patientId))
      .returning();

    if (!updatedPatient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    if (action === 'accept') {
      await recordTimelineEvent({
        incidentId: updatedPatient.incidentId,
        patientId: updatedPatient.id,
        stage: 'hospital_confirmed',
        actorName: user.name,
        notes: `Hospital confirmed readiness for ${updatedPatient.label}.`,
      });
      await createNotification({
        targetRole: 'dispatcher',
        title: 'Hospital Confirmed Pre-Alert',
        message: `${updatedPatient.label} accepted by receiving hospital.`,
        severity: 'success',
      });
    } else {
      await createNotification({
        targetRole: 'dispatcher',
        title: 'Hospital Rejected Pre-Alert',
        message: `${updatedPatient.label} rejected: "${rejectionReason}". Select alternative hospital.`,
        severity: 'critical',
      });
    }

    await recordAuditLog({
      incidentId: updatedPatient.incidentId,
      actorName: user.name,
      actorRole: user.role,
      action: action === 'accept' ? 'PRE_ALERT_ACCEPTED' : 'PRE_ALERT_REJECTED',
      details:
        action === 'accept'
          ? `Accepted ${updatedPatient.label}.`
          : `Rejected ${updatedPatient.label}: ${rejectionReason}`,
    });

    broadcastEvent('pre_alert_updated', updatedPatient);
    return NextResponse.json({ patient: updatedPatient });
  } catch (err) {
    console.error('PATCH /api/pre-alerts error:', err);
    return NextResponse.json({ error: 'Failed to respond to pre-alert' }, { status: 500 });
  }
}
