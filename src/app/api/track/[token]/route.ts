import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, ambulances, hospitals, incidents, patients, timelineEvents } from '@/db';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const [patient] = await db
      .select()
      .from(patients)
      .where(eq(patients.familyTrackingToken, token));

    if (!patient) {
      return NextResponse.json({ error: 'Invalid or expired tracking token' }, { status: 404 });
    }

    const [incident] = await db
      .select()
      .from(incidents)
      .where(eq(incidents.id, patient.incidentId));

    const hospital = patient.assignedHospitalId
      ? (
          await db
            .select()
            .from(hospitals)
            .where(eq(hospitals.id, patient.assignedHospitalId))
        )[0]
      : null;

    const ambulance = patient.assignedAmbulanceId
      ? (
          await db
            .select()
            .from(ambulances)
            .where(eq(ambulances.id, patient.assignedAmbulanceId))
        )[0]
      : null;

    const timeline = await db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.incidentId, patient.incidentId));

    // Return strictly limited, non-sensitive journey info
    return NextResponse.json({
      tracking: {
        patientLabel: patient.label,
        status: patient.status,
        preAlertStatus: patient.preAlertStatus,
        incidentTitle: incident?.title,
        incidentAddress: incident?.address,
        hospital: hospital
          ? { name: hospital.name, area: hospital.area, address: hospital.address }
          : null,
        ambulance: ambulance
          ? {
              vehicleNumber: ambulance.vehicleNumber,
              status: ambulance.status,
              currentLat: ambulance.currentLat,
              currentLng: ambulance.currentLng,
            }
          : null,
        timeline: timeline
          .filter((t) => t.patientId === null || t.patientId === patient.id)
          .map((t) => ({ stage: t.stage, timestamp: t.timestamp })),
      },
    });
  } catch (err) {
    console.error('GET /api/track/[token] error:', err);
    return NextResponse.json({ error: 'Failed to load tracking info' }, { status: 500 });
  }
}
