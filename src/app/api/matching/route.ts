import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, hospitals, incidents, patients } from '@/db';
import { matchHospitalsForPatient } from '@/services/matching';

const matchSchema = z.object({
  patientId: z.number(),
  excludeHospitalIds: z.array(z.number()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = matchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const [patient] = await db
      .select()
      .from(patients)
      .where(eq(patients.id, parsed.data.patientId));

    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    const [incident] = await db
      .select()
      .from(incidents)
      .where(eq(incidents.id, patient.incidentId));

    if (!incident) {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }

    const allHospitals = await db.select().from(hospitals);
    const matches = await matchHospitalsForPatient(
      { lat: incident.lat, lng: incident.lng },
      patient.requirements,
      allHospitals,
      parsed.data.excludeHospitalIds || []
    );

    return NextResponse.json({ matches });
  } catch (err) {
    console.error('POST /api/matching error:', err);
    return NextResponse.json({ error: 'Failed to match hospitals' }, { status: 500 });
  }
}
