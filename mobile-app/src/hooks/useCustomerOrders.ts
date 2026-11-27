import type { OrderWithRelations } from '@pedidos-ya/shared';
import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';
import { fetchCustomerOrders } from '@/services/orders';

interface UseCustomerOrdersResult {
  orders: OrderWithRelations[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/** Pedidos del cliente con actualización en vivo (Realtime). */
export function useCustomerOrders(customerId: string | null | undefined): UseCustomerOrdersResult {
  const [orders, setOrders] = useState<OrderWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!customerId) {
      setOrders([]);
      setLoading(false);
      return;
    }

    try {
      const data = await fetchCustomerOrders(customerId);
      setOrders(data);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar tus pedidos.');
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    void refresh();

    if (!customerId) return undefined;

    const channel = supabase
      .channel(`customer-orders:${customerId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `customer_id=eq.${customerId}`,
        },
        () => {
          void refresh();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [customerId, refresh]);

  return { orders, loading, error, refresh };
}
