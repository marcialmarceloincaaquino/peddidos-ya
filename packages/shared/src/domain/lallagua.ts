import type { Coordinates } from './geo';

/** Centro urbano de Llallagua, Provincia Bustillo, Potosí, Bolivia. */
export const LALLAGUA_CENTER: Coordinates = {
  latitude: -18.4233,
  longitude: -66.5856,
};

/** Delta inicial del mapa para mostrar el casco urbano de Llallagua. */
export const LALLAGUA_MAP_DELTA = {
  latitudeDelta: 0.035,
  longitudeDelta: 0.035,
};

export interface DeliveryZoneOption {
  id: string;
  label: string;
  center: Coordinates;
}

/** Zonas y barrios de referencia usados por clientes y repartidores. */
export const LALLAGUA_ZONES = [
  { id: 'centro', label: 'Zona Central', center: LALLAGUA_CENTER },
  { id: 'plaza_minero', label: 'Plaza del Minero', center: { latitude: -18.4227, longitude: -66.5878 } },
  { id: 'siglo_xx', label: 'Siglo XX', center: { latitude: -18.412, longitude: -66.583 } },
  { id: 'catavi', label: 'Catavi', center: { latitude: -18.4345, longitude: -66.593 } },
  { id: 'el_kenko', label: 'El Kenko', center: { latitude: -18.43, longitude: -66.576 } },
  { id: 'terminal', label: 'Terminal', center: { latitude: -18.418, longitude: -66.592 } },
] as const satisfies readonly DeliveryZoneOption[];

export type LallaguaZoneId = (typeof LALLAGUA_ZONES)[number]['id'];

export function findLallaguaZone(zoneId: string | null | undefined): DeliveryZoneOption | null {
  if (!zoneId) return null;
  return LALLAGUA_ZONES.find((zone) => zone.id === zoneId) ?? null;
}
