import { hospitals, PatientRequirements } from '@/db/schema';
import { calculateRoute, Coordinates } from './routing';

export type HospitalRow = typeof hospitals.$inferSelect;

export interface HospitalMatchResult {
  hospital: HospitalRow;
  eligible: boolean;
  confidence: 'confirmed' | 'stale' | 'unknown' | 'unavailable';
  distanceKm: number;
  etaMinutes: number;
  score: number;
  reasons: string[];
  exclusionReasons: string[];
}

const STALE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Determine hospital readiness confidence.
 * Never treats stale or unknown resources as available.
 */
export function getHospitalConfidence(
  h: HospitalRow
): 'confirmed' | 'stale' | 'unknown' | 'unavailable' {
  if (h.resourceStatus === 'unknown') return 'unknown';
  if (h.resourceStatus === 'unavailable') return 'unavailable';
  if (
    h.icuBedsAvailable === null ||
    h.emergencyBedsAvailable === null ||
    h.ventilatorsAvailable === null
  ) {
    return 'unknown';
  }
  const ageMs = Date.now() - new Date(h.lastUpdatedAt).getTime();
  if (h.resourceStatus === 'stale' || ageMs > STALE_THRESHOLD_MS) {
    return 'stale';
  }
  return 'confirmed';
}

/**
 * Match and rank hospitals for a specific patient's requirements.
 */
export async function matchHospitalsForPatient(
  origin: Coordinates,
  requirements: PatientRequirements,
  allHospitals: HospitalRow[],
  excludeHospitalIds: number[] = []
): Promise<HospitalMatchResult[]> {
  const results: HospitalMatchResult[] = await Promise.all(
    allHospitals.map(async (h) => {
      const confidence = getHospitalConfidence(h);
      const exclusionReasons: string[] = [];
      const reasons: string[] = [];

      if (excludeHospitalIds.includes(h.id)) {
        exclusionReasons.push('Previously rejected or excluded for this patient');
      }

      // 1. Freshness & confidence check
      if (confidence === 'unknown') {
        exclusionReasons.push('Resource availability is unknown (unconfirmed)');
      } else if (confidence === 'stale') {
        const mins = Math.round((Date.now() - new Date(h.lastUpdatedAt).getTime()) / 60000);
        exclusionReasons.push(`Resource data is stale (last updated ${mins}m ago)`);
      } else if (confidence === 'unavailable') {
        exclusionReasons.push('Hospital marked resources as unavailable');
      }

      // 2. Mandatory medical capabilities
      if (requirements.needsTrauma && !h.hasTrauma) {
        exclusionReasons.push('Missing Trauma Care capability');
      }
      if (requirements.needsNeurosurgery && !h.hasNeurosurgery) {
        exclusionReasons.push('Missing Neurosurgery capability');
      }
      if (requirements.needsOrthopedics && !h.hasOrthopedics) {
        exclusionReasons.push('Missing Orthopedics capability');
      }

      // 3. Bed & ventilator availability (only if confirmed)
      if (confidence === 'confirmed') {
        if (requirements.needsIcu && (h.icuBedsAvailable ?? 0) < 1) {
          exclusionReasons.push('No ICU beds available');
        }
        if (requirements.needsVentilator && (h.ventilatorsAvailable ?? 0) < 1) {
          exclusionReasons.push('No ventilators available');
        }
        if ((h.emergencyBedsAvailable ?? 0) < 1) {
          exclusionReasons.push('No emergency beds available');
        }
      }

      // 4. Calculate ETA via OSRM (with Haversine fallback)
      const route = await calculateRoute(origin, { lat: h.lat, lng: h.lng }, false);

      const eligible = exclusionReasons.length === 0;

      if (eligible) {
        const minsAgo = Math.max(
          1,
          Math.round((Date.now() - new Date(h.lastUpdatedAt).getTime()) / 60000)
        );
        reasons.push(`Readiness confirmed ${minsAgo}m ago`);
        if (requirements.needsIcu) reasons.push(`${h.icuBedsAvailable} ICU beds free`);
        if (requirements.needsVentilator)
          reasons.push(`${h.ventilatorsAvailable} ventilators free`);
        if (requirements.needsNeurosurgery && h.hasNeurosurgery)
          reasons.push('Neurosurgery available');
        if (requirements.needsOrthopedics && h.hasOrthopedics)
          reasons.push('Orthopedics available');
        reasons.push(`Estimated ${route.durationMinutes} min ETA (${route.distanceKm} km)`);
      }

      // Score: lower ETA is better; bonus for extra ICU beds
      const score = eligible
        ? Math.max(1, 100 - route.durationMinutes * 2 + (h.icuBedsAvailable ?? 0) * 3)
        : 0;

      return {
        hospital: h,
        eligible,
        confidence,
        distanceKm: route.distanceKm,
        etaMinutes: route.durationMinutes,
        score,
        reasons,
        exclusionReasons,
      };
    })
  );

  // Sort: eligible first (by score desc), then ineligible (by ETA asc)
  return results.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    if (a.eligible) return b.score - a.score;
    return a.etaMinutes - b.etaMinutes;
  });
}
