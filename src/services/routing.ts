export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceKm: number;
  durationMinutes: number;
  geometry: [number, number][]; // [lat, lng] pairs for Leaflet
  isFallback: boolean;
  alternatives?: {
    distanceKm: number;
    durationMinutes: number;
    geometry: [number, number][];
  }[];
}

const OSRM_BASE_URL =
  process.env.NEXT_PUBLIC_OSRM_URL || 'https://router.project-osrm.org';

/**
 * Haversine distance in kilometers (used as fallback when OSRM is unreachable).
 */
export function haversineKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const c =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinDLng *
      sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c));
}

/**
 * Calculate road route, distance, ETA, and alternatives using OSRM.
 * Falls back to Haversine straight-line estimate if OSRM fails or times out.
 */
export async function calculateRoute(
  from: Coordinates,
  to: Coordinates,
  withAlternatives = true
): Promise<RouteResult> {
  const url = `${OSRM_BASE_URL}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&alternatives=${withAlternatives ? 'true' : 'false'}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`OSRM HTTP ${res.status}`);
    }

    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes?.length) {
      throw new Error('OSRM returned no routes');
    }

    const primary = data.routes[0];
    const toLatLng = (coords: [number, number][]): [number, number][] =>
      coords.map(([lng, lat]) => [lat, lng]);

    const alternatives = data.routes.slice(1).map((r: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }) => ({
      distanceKm: Number((r.distance / 1000).toFixed(2)),
      durationMinutes: Math.max(1, Math.round(r.duration / 60)),
      geometry: toLatLng(r.geometry.coordinates),
    }));

    return {
      distanceKm: Number((primary.distance / 1000).toFixed(2)),
      durationMinutes: Math.max(1, Math.round(primary.duration / 60)),
      geometry: toLatLng(primary.geometry.coordinates),
      isFallback: false,
      alternatives,
    };
  } catch {
    const dist = haversineKm(from, to);
    // Assume ~28 km/h average Mumbai urban emergency speed for fallback
    const mins = Math.max(2, Math.round((dist / 28) * 60));
    return {
      distanceKm: Number(dist.toFixed(2)),
      durationMinutes: mins,
      geometry: [
        [from.lat, from.lng],
        [to.lat, to.lng],
      ],
      isFallback: true,
      alternatives: [],
    };
  }
}
