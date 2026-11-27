import type { Coordinates, OrderWithRelations } from '@pedidos-ya/shared';
import { useCallback, useEffect, useState } from 'react';

import {
  fetchLatestDriverLocation,
  fetchOrderById,
  subscribeToDriverLocation,
  subscribeToOrder,
} from '@/services/orders';

interface UseOrderTrackingResult {
  order: OrderWithRelations | null;
  driverCoords: Coordinates | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/** Detalle de un pedido + seguimiento en vivo del repartidor. */
export function useOrderTracking(orderId: string | null | undefined): UseOrderTrackingResult {
  const [order, setOrder] = useState<OrderWithRelations | null>(null);
  const [driverCoords, setDriverCoords] = useState<Coordinates | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    try {
      const data = await fetchOrderById(orderId);
      setOrder(data);
      setError(data ? null : 'Pedido no encontrado.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar el pedido.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void refresh();
    if (!orderId) return undefined;
    const subscription = subscribeToOrder(orderId, () => {
      void refresh();
    });
    return () => subscription.unsubscribe();
  }, [orderId, refresh]);

  const driverId = order?.driver_id ?? null;

  useEffect(() => {
    if (!driverId) {
      setDriverCoords(null);
      return undefined;
    }

    let cancelled = false;

    const load = async () => {
      const latest = await fetchLatestDriverLocation(driverId);
      if (!cancelled && latest) {
        setDriverCoords({ latitude: latest.latitude, longitude: latest.longitude });
      }
    };

    void load();
    const subscription = subscribeToDriverLocation(driverId, () => {
      void load();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [driverId]);

  return { order, driverCoords, loading, error, refresh };
}
