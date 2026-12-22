import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core';

// 1. Users (RBAC: dispatcher | hospital | ambulance | family)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').notNull(), // 'dispatcher' | 'hospital' | 'ambulance' | 'family'
  hospitalId: integer('hospital_id'),
  ambulanceId: integer('ambulance_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Hospitals (Mumbai network with readiness & freshness)
export const hospitals = pgTable('hospitals', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  area: text('area').notNull(),
  address: text('address').notNull(),
  phone: text('phone').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  icuBedsAvailable: integer('icu_beds_available'), // null = unknown
  emergencyBedsAvailable: integer('emergency_beds_available'),
  ventilatorsAvailable: integer('ventilators_available'),
  hasTrauma: boolean('has_trauma').default(false).notNull(),
  hasNeurosurgery: boolean('has_neurosurgery').default(false).notNull(),
  hasOrthopedics: boolean('has_orthopedics').default(false).notNull(),
  resourceStatus: text('resource_status').default('available').notNull(), // 'available' | 'unavailable' | 'stale' | 'unknown'
  lastUpdatedAt: timestamp('last_updated_at').defaultNow().notNull(),
});

// 3. Ambulances (Fleet + simulated GPS)
export const ambulances = pgTable('ambulances', {
  id: serial('id').primaryKey(),
  vehicleNumber: text('vehicle_number').notNull().unique(),
  type: text('type').notNull(), // 'ALS' | 'BLS' | 'ICU_MOBILE'
  crewName: text('crew_name').notNull(),
  crewPhone: text('crew_phone').notNull(),
  status: text('status').default('available').notNull(),
  // 'available' | 'assigned' | 'en_route_scene' | 'at_scene' | 'patient_picked_up' | 'en_route_hospital' | 'at_hospital'
  currentLat: doublePrecision('current_lat').notNull(),
  currentLng: doublePrecision('current_lng').notNull(),
  lastGpsUpdate: timestamp('last_gps_update').defaultNow().notNull(),
});

// 4. Incidents (Emergency events)
export const incidents = pgTable('incidents', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  address: text('address').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  severity: text('severity').default('critical').notNull(), // 'critical' | 'high' | 'moderate'
  status: text('status').default('active').notNull(), // 'active' | 'resolved'
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export interface PatientRequirements {
  needsIcu: boolean;
  needsTrauma: boolean;
  needsNeurosurgery: boolean;
  needsOrthopedics: boolean;
  needsVentilator: boolean;
  notes?: string;
}

// 5. Patients (Multi-patient records per incident)
export const patients = pgTable('patients', {
  id: serial('id').primaryKey(),
  incidentId: integer('incident_id')
    .references(() => incidents.id, { onDelete: 'cascade' })
    .notNull(),
  label: text('label').notNull(), // Synthetic label e.g. "Patient A (Adult Male, ~35y)"
  triageLevel: text('triage_level').default('critical').notNull(), // 'critical' | 'urgent' | 'stable'
  requirements: jsonb('requirements').$type<PatientRequirements>().notNull(),
  assignedHospitalId: integer('assigned_hospital_id').references(() => hospitals.id),
  assignedAmbulanceId: integer('assigned_ambulance_id').references(() => ambulances.id),
  preAlertStatus: text('pre_alert_status').default('none').notNull(), // 'none' | 'pending' | 'accepted' | 'rejected'
  rejectionReason: text('rejection_reason'),
  rerouteRequired: boolean('reroute_required').default(false).notNull(),
  rerouteReason: text('reroute_reason'),
  familyTrackingToken: text('family_tracking_token').notNull().unique(),
  status: text('status').default('awaiting_dispatch').notNull(),
  // 'awaiting_dispatch' | 'ambulance_assigned' | 'at_scene' | 'picked_up' | 'en_route_hospital' | 'at_hospital' | 'handover_completed'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. Golden Hour Timeline Events
export const timelineEvents = pgTable('timeline_events', {
  id: serial('id').primaryKey(),
  incidentId: integer('incident_id')
    .references(() => incidents.id, { onDelete: 'cascade' })
    .notNull(),
  patientId: integer('patient_id').references(() => patients.id, { onDelete: 'cascade' }),
  stage: text('stage').notNull(),
  // 'emergency_reported' | 'ambulance_assigned' | 'ambulance_at_scene' | 'patient_picked_up' | 'hospital_pre_alert_sent' | 'hospital_confirmed' | 'ambulance_at_hospital' | 'handover_completed'
  actorName: text('actor_name').notNull(),
  notes: text('notes'),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// 7. Real-time Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  targetRole: text('target_role').notNull(), // 'dispatcher' | 'hospital' | 'ambulance' | 'all'
  targetHospitalId: integer('target_hospital_id'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  severity: text('severity').default('info').notNull(), // 'critical' | 'warning' | 'success' | 'info'
  isRead: boolean('is_read').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Incident Audit Logs
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  incidentId: integer('incident_id').references(() => incidents.id, { onDelete: 'cascade' }),
  actorName: text('actor_name').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
