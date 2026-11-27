import type { AvailableOrder, Coordinates } from '@pedidos-ya/shared';
import { useCallback, useEffect, useState } from 'react';

import { fetchAvailableOrders } from '@/services/drivers';

interface UseAvailableOrdersResult {
  orders: AvailableOrder[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/** Pedidos listos para recoger cercanos al repartidor (refresco cada 15 s). */
export function useAvailableOrders(
  coords: Coordinates | null,
  radiusMeters = 5000,
): UseAvailableOrdersResult {
  const [orders, setOrders] = useState<AvailableOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!coords) {
      setLoading(false);
      return;
    }

    try {
      const data = await fetchAvailableOrders(coords, radiusMeters);
      setOrders(data);
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'No se pudieron cargar los pedidos disponibles.',
      );
    } finally {
      setLoading(false);
    }
  }, [coords, radiusMeters]);

  useEffect(() => {
    void refresh();
    if (!coords) return undefined;

    const interval = setInterval(() => {
      void refresh();
    }, 15_000);

    return () => clearInterval(interval);
  }, [coords, refresh]);

  return { orders, loading, error, refresh };
}
