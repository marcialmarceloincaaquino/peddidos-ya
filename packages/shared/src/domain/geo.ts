export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const EARTH_RADIUS_METERS = 6_371_008.8;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

export function isValidLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

export function isValidCoordinates(coords: Coordinates | null | undefined): coords is Coordinates {
  return (
    !!coords &&
    isValidLatitude(coords.latitude) &&
    isValidLongitude(coords.longitude)
  );
}

/**
 * Distancia en metros entre dos puntos (Haversine).
 * La fuente de verdad en el backend es PostGIS; esta utilidad sirve para
 * estimaciones y validaciones rápidas en el cliente.
 */
export function haversineDistanceMeters(a: Coordinates, b: Coordinates): number {
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const deltaLat = toRadians(b.latitude - a.latitude);
  const deltaLng = toRadians(b.longitude - a.longitude);

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isWithinRadius(center: Coordinates, point: Coordinates, radiusMeters: number): boolean {
  return haversineDistanceMeters(center, point) <= radiusMeters;
}

export function sortByDistance<T extends { distanceMeters: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.distanceMeters - b.distanceMeters);
}

/** Formato legible: "850 m" o "2,4 km". */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  return `${km.toFixed(km < 10 ? 1 : 0).replace('.', ',')} km`;
}

/** Valor listo para `geography(Point,4326)` en PostGIS (lng lat). */
export function toPostGISPoint(coords: Coordinates): string {
  return `SRID=4326;POINT(${coords.longitude} ${coords.latitude})`;
}

/** Bounding box aproximado para prefiltros de mapas. */
export function boundingBox(center: Coordinates, radiusMeters: number) {
  const latDelta = (radiusMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const lngDelta =
    latDelta / Math.max(Math.cos(toRadians(center.latitude)), 0.000001);

  return {
    minLatitude: center.latitude - latDelta,
    maxLatitude: center.latitude + latDelta,
    minLongitude: center.longitude - lngDelta,
    maxLongitude: center.longitude + lngDelta,
  };
}
