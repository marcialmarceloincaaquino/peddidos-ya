import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  PAYMENT_METHOD_LABELS,
  findLallaguaZone,
  formatMoney,
  type ApiOrder,
} from '@pedidos-ya/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { OrderMap, type MapPoint } from '@/components/maps/OrderMap';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { fetchOrders, updateOrderStatus } from '@/services/api/orders';
import { useAuthStore } from '@/stores/authStore';

export default function DriverAvailableScreen() {
  const profile = useAuthStore((state) => state.profile);

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await fetchOrders({ status: ['listo_para_recoger', 'en_camino'] });
      const visible = data.filter(
        (order) => order.status === 'listo_para_recoger' || order.driver_id === profile.id,
      );
      setOrders(visible);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar los pedidos.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const interval = setInterval(() => {
        void refresh();
      }, 15_000);
      return () => clearInterval(interval);
    }, [refresh]),
  );

  const runAction = async (order: ApiOrder) => {
    if (!profile) return;
    setActingId(order.id);
    setError(null);
    try {
      if (order.status === 'listo_para_recoger') {
        await updateOrderStatus(order.id, { status: 'en_camino', driver_id: profile.id });
      } else {
        await updateOrderStatus(order.id, { status: 'entregado' });
      }
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo actualizar el pedido.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-2xl font-bold text-neutral-900">Pedidos disponibles</Text>
        <Text className="mt-1 text-sm text-neutral-500">
          Tomá un pedido listo para recoger o cerrá el que tenés en camino.
        </Text>

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator color="#ea580c" />
          </View>
        ) : null}

        {error ? <Text className="mt-4 text-sm text-red-600">{error}</Text> : null}

        {!loading && orders.length === 0 ? (
          <EmptyState
            title="No hay pedidos por ahora"
            description="Cuando un comercio marque un pedido como listo va a aparecer acá."
          />
        ) : null}

        <View className="mt-4">
          {orders.map((order) => {
            const isMine = order.driver_id === profile?.id;
            const isReady = order.status === 'listo_para_recoger';
            const itemCount = order.items.reduce((total, item) => total + item.quantity, 0);
            const points: MapPoint[] = [];
            if (order.store_latitude != null && order.store_longitude != null) {
              points.push({
                latitude: order.store_latitude,
                longitude: order.store_longitude,
                title: order.store_name ?? 'Comercio',
                color: '#2563eb',
              });
            }
            points.push({
              latitude: order.delivery_latitude,
              longitude: order.delivery_longitude,
              title: 'Cliente',
              color: '#16a34a',
            });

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
                      {itemCount} {itemCount === 1 ? 'artículo' : 'artículos'} ·{' '}
                      {PAYMENT_METHOD_LABELS[order.payment_method]}
                    </Text>
                  </View>
                  <Badge
                    label={ORDER_STATUS_LABELS[order.status]}
                    tone={ORDER_STATUS_TONE[order.status]}
                  />
                </View>

                <View className="mt-3 gap-1">
                  {order.delivery_zone ? (
                    <Text className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                      {findLallaguaZone(order.delivery_zone)?.label ?? order.delivery_zone}
                    </Text>
                  ) : null}
                  <Text className="text-sm text-neutral-600">
                    Entregar en: {order.delivery_address}
                  </Text>
                  {order.delivery_reference ? (
                    <Text className="text-sm text-neutral-500">
                      Referencia: {order.delivery_reference}
                    </Text>
                  ) : null}
                  <Text className="text-sm text-neutral-600">
                    Total a cobrar: {formatMoney(order.total)}
                  </Text>
                  {isMine ? (
                    <Text className="text-sm font-medium text-emerald-700">
                      Pedido asignado a vos
                    </Text>
                  ) : null}
                </View>

                <View className="mt-3">
                  <OrderMap points={points} height={170} />
                </View>

                <Button
                  title={isReady ? 'Tomar pedido' : 'Marcar como entregado'}
                  loading={actingId === order.id}
                  onPress={() => void runAction(order)}
                  className="mt-4"
                />
              </View>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}
