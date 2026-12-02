import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  formatDateTime,
  formatMoney,
  type ApiOrder,
} from '@pedidos-ya/shared';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { fetchOrders, updateOrderStatus } from '@/services/api/orders';
import { useAuthStore } from '@/stores/authStore';

export default function ClientOrdersScreen() {
  const profile = useAuthStore((state) => state.profile);
  // El carrito navega con `refresh=<timestamp>` para forzar una recarga tras
  // confirmar un pedido, incluso si la pantalla ya estaba montada.
  const { refresh: refreshParam } = useLocalSearchParams<{ refresh?: string }>();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await fetchOrders({ customerId: profile.id });
      setOrders(data);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar tus pedidos.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh, refreshParam]),
  );

  const simulateMerchantReady = async (order: ApiOrder) => {
    setSimulatingId(order.id);
    setError(null);
    try {
      if (order.status === 'pendiente') {
        await updateOrderStatus(order.id, { status: 'aceptado' });
      }
      await updateOrderStatus(order.id, { status: 'listo_para_recoger' });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo actualizar el pedido.');
    } finally {
      setSimulatingId(null);
    }
  };

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-2xl font-bold text-neutral-900">Mis pedidos</Text>
        <Text className="mt-1 text-sm text-neutral-500">
          Seguí el estado de tus pedidos.
        </Text>

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator color="#ea580c" />
          </View>
        ) : null}

        {error ? <Text className="mt-4 text-sm text-red-600">{error}</Text> : null}

        {!loading && orders.length === 0 ? (
          <EmptyState
            title="Todavía no hiciste pedidos"
            description="Cuando hagas tu primer pedido lo vas a ver acá."
            actionTitle="Ver comercios"
            onAction={() => router.push('/client-home')}
          />
        ) : null}

        <View className="mt-4">
          {orders.map((order) => {
            const canSimulate =
              order.status === 'pendiente' || order.status === 'aceptado';
            const itemCount = order.items.reduce((total, item) => total + item.quantity, 0);

            return (
              <View
                key={order.id}
                className="mb-3 rounded-2xl border border-neutral-200 bg-white p-4"
              >
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-base font-semibold text-neutral-900">
                      {order.store_name ?? 'Comercio'}
                    </Text>
                    <Text className="mt-1 text-xs text-neutral-400">
                      {formatDateTime(order.created_at)} · {itemCount}{' '}
                      {itemCount === 1 ? 'artículo' : 'artículos'}
                    </Text>
                  </View>
                  <Badge
                    label={ORDER_STATUS_LABELS[order.status]}
                    tone={ORDER_STATUS_TONE[order.status]}
                  />
                </View>

                <View className="mt-3 flex-row items-center justify-between border-t border-neutral-100 pt-3">
                  <Text className="text-sm text-neutral-600">
                    {formatMoney(order.total)}
                  </Text>
                  <Text className="text-xs text-neutral-500">{order.delivery_address}</Text>
                </View>

                {canSimulate ? (
                  <Button
                    title="Simular local: pedido listo"
                    variant="secondary"
                    loading={simulatingId === order.id}
                    onPress={() => void simulateMerchantReady(order)}
                    className="mt-3 py-2"
                  />
                ) : null}
              </View>
            );
          })}
        </View>

        {orders.length > 0 ? (
          <Pressable onPress={() => void refresh()} className="mb-8 mt-2">
            <Text className="text-center text-sm text-brand-600">Actualizar</Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}
