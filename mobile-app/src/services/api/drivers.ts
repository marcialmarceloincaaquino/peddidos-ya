import type { ApiDriverLocation, ApiUpdateDriverLocationRequest } from '@pedidos-ya/shared';

import { api } from '@/lib/api';

/** Publica la posición actual del repartidor para el seguimiento en vivo del cliente. */
export function updateDriverLocation(
  driverId: string,
  input: ApiUpdateDriverLocationRequest,
): Promise<ApiDriverLocation> {
  return api.patch<ApiDriverLocation>(`/api/drivers/${driverId}/location`, input);
}
