import { db } from './index';
import {
  users,
  hospitals,
  ambulances,
  incidents,
  patients,
  timelineEvents,
  notifications,
  auditLogs,
} from './schema';

export async function seedDatabase() {
  console.log('Seeding ResQRoute synthetic Mumbai database...');

  // Clear existing data in reverse dependency order
  await db.delete(auditLogs);
  await db.delete(notifications);
  await db.delete(timelineEvents);
  await db.delete(patients);
  await db.delete(incidents);
  await db.delete(ambulances);
  await db.delete(hospitals);
  await db.delete(users);

  const now = new Date();
  const minsAgo = (m: number) => new Date(now.getTime() - m * 60 * 1000);

  // 1. Seed Hospitals (Synthetic Mumbai Network)
  const insertedHospitals = await db
    .insert(hospitals)
    .values([
      {
        name: 'Kokilaben Dhirubhai Ambani Hospital (Sim)',
        area: 'Andheri West',
        address: 'Rao Saheb Achutrao Patwardhan Marg, Four Bungalows, Andheri West, Mumbai',
        phone: '+91-22-4269-6969',
        lat: 19.1313,
        lng: 72.8253,
        icuBedsAvailable: 4,
        emergencyBedsAvailable: 8,
        ventilatorsAvailable: 3,
        hasTrauma: true,
        hasNeurosurgery: true,
        hasOrthopedics: true,
        resourceStatus: 'available',
        lastUpdatedAt: minsAgo(4),
      },
      {
        name: 'CritiCare Asia Multispeciality (Sim)',
        area: 'Andheri East',
        address: 'Plot No 516, Teli Galli, Andheri East, Mumbai',
        phone: '+91-22-6775-6600',
        lat: 19.1197,
        lng: 72.8535,
        icuBedsAvailable: 2,
        emergencyBedsAvailable: 5,
        ventilatorsAvailable: 2,
        hasTrauma: true,
        hasNeurosurgery: false,
        hasOrthopedics: true,
        resourceStatus: 'available',
        lastUpdatedAt: minsAgo(7),
      },
      {
        name: 'Nanavati Max Super Speciality (Sim)',
        area: 'Vile Parle West',
        address: 'S.V. Road, Vile Parle West, Mumbai',
        phone: '+91-22-2626-7500',
        lat: 19.0956,
        lng: 72.8404,
        icuBedsAvailable: 5,
        emergencyBedsAvailable: 10,
        ventilatorsAvailable: 4,
        hasTrauma: true,
        hasNeurosurgery: true,
        hasOrthopedics: true,
        resourceStatus: 'available',
        lastUpdatedAt: minsAgo(2),
      },
      {
        name: 'Hiranandani Hospital Powai (Sim)',
        area: 'Powai',
        address: 'Hill Side Avenue, Hiranandani Gardens, Powai, Mumbai',
        phone: '+91-22-2576-3300',
        lat: 19.1205,
        lng: 72.9102,
        icuBedsAvailable: 3,
        emergencyBedsAvailable: 6,
        ventilatorsAvailable: 2,
        hasTrauma: true,
        hasNeurosurgery: true,
        hasOrthopedics: true,
        resourceStatus: 'available',
        lastUpdatedAt: minsAgo(11),
      },
      {
        name: 'Cooper Municipal General Hospital (Sim)',
        area: 'Juhu / Vile Parle',
        address: 'Bhaktivedanta Swami Marg, Juhu, Mumbai',
        phone: '+91-22-2620-7254',
        lat: 19.1075,
        lng: 72.8369,
        icuBedsAvailable: 1,
        emergencyBedsAvailable: 4,
        ventilatorsAvailable: 1,
        hasTrauma: true,
        hasNeurosurgery: false,
        hasOrthopedics: true,
        resourceStatus: 'stale', // > 45 mins old
        lastUpdatedAt: minsAgo(52),
      },
      {
        name: 'Lilavati Hospital & Research Centre (Sim)',
        area: 'Bandra West',
        address: 'A-791, Bandra Reclamation, Bandra West, Mumbai',
        phone: '+91-22-2675-1000',
        lat: 19.0510,
        lng: 72.8286,
        icuBedsAvailable: null, // Unknown
        emergencyBedsAvailable: null,
        ventilatorsAvailable: null,
        hasTrauma: true,
        hasNeurosurgery: true,
        hasOrthopedics: true,
        resourceStatus: 'unknown',
        lastUpdatedAt: minsAgo(180),
      },
    ])
    .returning();

  // 2. Seed Ambulances
  const insertedAmbulances = await db
    .insert(ambulances)
    .values([
      {
        vehicleNumber: 'MH-02-RESQ-101',
        type: 'ALS',
        crewName: 'R. Deshmukh & Dr. S. Kulkarni',
        crewPhone: '+91-98201-11001',
        status: 'available',
        currentLat: 19.1245,
        currentLng: 72.8380,
        lastGpsUpdate: minsAgo(1),
      },
      {
        vehicleNumber: 'MH-02-RESQ-104',
        type: 'ICU_MOBILE',
        crewName: 'A. Patil & Nurse P. Nair',
        crewPhone: '+91-98201-11004',
        status: 'available',
        currentLat: 19.1130,
        currentLng: 72.8490,
        lastGpsUpdate: minsAgo(1),
      },
      {
        vehicleNumber: 'MH-02-RESQ-108',
        type: 'BLS',
        crewName: 'V. Shinde & K. Yadav',
        crewPhone: '+91-98201-11008',
        status: 'available',
        currentLat: 19.1010,
        currentLng: 72.8350,
        lastGpsUpdate: minsAgo(2),
      },
      {
        vehicleNumber: 'MH-03-RESQ-202',
        type: 'ALS',
        crewName: 'M. Shaikh & Dr. R. Joshi',
        crewPhone: '+91-98201-12002',
        status: 'available',
        currentLat: 19.1180,
        currentLng: 72.8910,
        lastGpsUpdate: minsAgo(3),
      },
    ])
    .returning();

  // 3. Seed Users (4 Roles)
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        name: 'Vikram Mehta (Chief Dispatcher)',
        email: 'dispatcher@resqroute.in',
        role: 'dispatcher',
      },
      {
        name: 'Dr. Ananya Rao (Kokilaben ER)',
        email: 'hospital@resqroute.in',
        role: 'hospital',
        hospitalId: insertedHospitals[0].id,
      },
      {
        name: 'R. Deshmukh (Amb MH-02-101)',
        email: 'ambulance@resqroute.in',
        role: 'ambulance',
        ambulanceId: insertedAmbulances[0].id,
      },
      {
        name: 'Priya Sharma (Family)',
        email: 'family@resqroute.in',
        role: 'family',
      },
    ])
    .returning();

  // 4. Seed Main Demo Incident: Andheri West Link Road Multi-Vehicle Collision
  const [demoIncident] = await db
    .insert(incidents)
    .values({
      title: 'Andheri Link Road Multi-Vehicle Collision (Demo)',
      description:
        'High-impact collision near DN Nagar Metro Station, Andheri West. Three injured individuals requiring independent triage, hospital matching, and ambulance dispatch.',
      address: 'New Link Road, Near DN Nagar Metro Station, Andheri West, Mumbai 400053',
      lat: 19.1241,
      lng: 72.8312,
      severity: 'critical',
      status: 'active',
      createdBy: insertedUsers[0].id,
    })
    .returning();

  // 5. Seed 3 Separate Patients for the Andheri Incident
  const insertedPatients = await db
    .insert(patients)
    .values([
      {
        incidentId: demoIncident.id,
        label: 'Patient A — Adult Male (~34y, Synthetic)',
        triageLevel: 'critical',
        requirements: {
          needsIcu: true,
          needsTrauma: true,
          needsNeurosurgery: true,
          needsOrthopedics: false,
          needsVentilator: true,
          notes: 'Suspected head trauma & respiratory distress (verified by on-scene paramedic).',
        },
        familyTrackingToken: 'TRK-ANDHERI-P1',
        status: 'awaiting_dispatch',
      },
      {
        incidentId: demoIncident.id,
        label: 'Patient B — Adult Female (~29y, Synthetic)',
        triageLevel: 'urgent',
        requirements: {
          needsIcu: false,
          needsTrauma: true,
          needsNeurosurgery: false,
          needsOrthopedics: true,
          needsVentilator: false,
          notes: 'Suspected lower-limb fracture & lacerations (verified by on-scene paramedic).',
        },
        familyTrackingToken: 'TRK-ANDHERI-P2',
        status: 'awaiting_dispatch',
      },
      {
        incidentId: demoIncident.id,
        label: 'Patient C — Senior Male (~58y, Synthetic)',
        triageLevel: 'critical',
        requirements: {
          needsIcu: true,
          needsTrauma: true,
          needsNeurosurgery: false,
          needsOrthopedics: true,
          needsVentilator: false,
          notes: 'Chest impact & pelvic trauma; requires ICU & Ortho.',
        },
        familyTrackingToken: 'TRK-ANDHERI-P3',
        status: 'awaiting_dispatch',
      },
    ])
    .returning();

  // 6. Initial Golden Hour Timeline Event
  await db.insert(timelineEvents).values({
    incidentId: demoIncident.id,
    stage: 'emergency_reported',
    actorName: 'Vikram Mehta (Chief Dispatcher)',
    notes: 'Incident reported at Andheri West Link Road with 3 injured patients.',
  });

  // 7. Initial Notification
  await db.insert(notifications).values({
    targetRole: 'dispatcher',
    title: 'Active Critical Incident: Andheri West',
    message: `${insertedPatients.length} patients awaiting hospital matching and ambulance dispatch.`,
    severity: 'critical',
  });

  // 8. Initial Audit Log
  await db.insert(auditLogs).values({
    incidentId: demoIncident.id,
    actorName: 'Vikram Mehta (Chief Dispatcher)',
    actorRole: 'dispatcher',
    action: 'INCIDENT_CREATED',
    details: 'Created Andheri Link Road Multi-Vehicle Collision with 3 synthetic patient records.',
  });

  console.log('Seed completed successfully.');
}

// Allow running directly via `npx tsx src/db/seed.ts`
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
