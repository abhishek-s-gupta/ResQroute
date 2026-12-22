import { db } from '@/db';
import { auditLogs, notifications, timelineEvents } from '@/db/schema';
import { broadcastEvent } from '@/lib/events';

export type GoldenHourStage =
  | 'emergency_reported'
  | 'ambulance_assigned'
  | 'ambulance_at_scene'
  | 'patient_picked_up'
  | 'hospital_pre_alert_sent'
  | 'hospital_confirmed'
  | 'ambulance_at_hospital'
  | 'handover_completed';

export async function recordTimelineEvent(params: {
  incidentId: number;
  patientId?: number;
  stage: GoldenHourStage;
  actorName: string;
  notes?: string;
}) {
  const [event] = await db
    .insert(timelineEvents)
    .values({
      incidentId: params.incidentId,
      patientId: params.patientId,
      stage: params.stage,
      actorName: params.actorName,
      notes: params.notes,
    })
    .returning();

  broadcastEvent('timeline_updated', event);
  return event;
}

export async function recordAuditLog(params: {
  incidentId?: number;
  actorName: string;
  actorRole: string;
  action: string;
  details: string;
}) {
  const [log] = await db
    .insert(auditLogs)
    .values({
      incidentId: params.incidentId,
      actorName: params.actorName,
      actorRole: params.actorRole,
      action: params.action,
      details: params.details,
    })
    .returning();

  return log;
}

export async function createNotification(params: {
  targetRole: 'dispatcher' | 'hospital' | 'ambulance' | 'all';
  targetHospitalId?: number;
  title: string;
  message: string;
  severity?: 'critical' | 'warning' | 'success' | 'info';
}) {
  const [notif] = await db
    .insert(notifications)
    .values({
      targetRole: params.targetRole,
      targetHospitalId: params.targetHospitalId,
      title: params.title,
      message: params.message,
      severity: params.severity || 'info',
    })
    .returning();

  broadcastEvent('notification', notif);
  return notif;
}
