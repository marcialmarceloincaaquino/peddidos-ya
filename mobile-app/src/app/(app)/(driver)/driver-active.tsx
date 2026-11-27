import type { OrderWithRelations } from '@pedidos-ya/shared';
import { formatMoney } from '@pedidos-ya/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';

import { OrderMap, type MapPoint } from '@/components/maps/OrderMap';
import { PaymentSummary } from '@/components/orders/PaymentSummary';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useLocation } from '@/hooks/useLocation';
import {
  fetchActiveDriverOrder,
  markOrderDelivered,
  updateDriverLocation,
} from '@/services/drivers';
import { useAuthStore } from '@/stores/authStore';

export default function DriverActiveScreen() {
  const profile = useAuthStore((state) => state.profile);
  const { coords } = useLocation({ watch: true });

  const [order, setOrder] = useState<OrderWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [delivering, setDelivering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastLocationSent = useRef(0);

  const refresh = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await fetchActiveDriverOrder(profile.id);
      setOrder(data);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar tu pedido.');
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

  useEffect(() => {
    if (!order || !coords) return;
    const now = Date.now();
    if (now - lastLocationSent.current < 9_000) return;
    lastLocationSent.current = now;
    updateDriverLocation(coords).catch(() => {
      // Si falla el envío puntual, el próximo intervalo reintenta.
    });
  }, [coords, order]);

  const onDeliver = () => {
    if (!order) return;
    Alert.alert('Confirmar entrega', '¿Ya entregaste el pedido al cliente?', [
      { text: 'Todavía no', style: 'cancel' },
      {
        text: 'Sí, entregado',
        onPress: () => {
          void (async () => {
            setDelivering(true);
            setError(null);
            try {
              await markOrderDelivered(order.id);
              setOrder(null);
            } catch (cause) {
              setError(
                cause instanceof Error ? cause.message : 'No se pudo finalizar el pedido.',
              );
            } finally {
              setDelivering(false);
            }
          })();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#ea580c" />
        </View>
      </Screen>
    );
  }

  if (!order) {
    return (
      <Screen>
        <View className="px-5 pt-6">
          <Text className="text-2xl font-bold text-neutral-900">Pedido en curso</Text>
          <EmptyState
            title="No tenés pedidos en curso"
            description="Aceptá un pedido disponible para empezar."
            actionTitle="Ver disponibles"
            onAction={() => router.push('/driver-available')}
          />
          {error ? <Text className="mt-2 text-sm text-red-600">{error}</Text> : null}
        </View>
      </Screen>
    );
  }

  const points: MapPoint[] = [];
  if (order.merchant) {
    points.push({
      latitude: order.merchant.latitude,
      longitude: order.merchant.longitude,
      title: order.merchant.name,
      color: '#2563eb',
    });
  }
  points.push({
    latitude: order.delivery_latitude,
    longitude: order.delivery_longitude,
    title: 'Cliente',
    color: '#16a34a',
  });
  if (coords) {
    points.push({
      latitude: coords.latitude,
      longitude: coords.longitude,
      title: 'Tu posición',
      color: '#ea580c',
    });
  }

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-sm text-neutral-500">Pedido #{order.code}</Text>
        <Text className="mt-1 text-2xl font-bold text-neutral-900">En camino</Text>

        <View className="mt-4">
          <OrderMap points={points} height={240} />
        </View>

        <Card className="mt-4">
          <Text className="text-base font-semibold text-neutral-900">
            {order.merchant?.name ?? 'Comercio'}
          </Text>
          <Text className="mt-2 text-sm text-neutral-600">
            Recoger: {order.merchant?.address_line ?? '—'}
          </Text>
          <Text className="mt-1 text-sm text-neutral-600">
            Entregar: {order.delivery_address_line}
          </Text>
          {order.delivery_reference ? (
            <Text className="mt-1 text-sm text-neutral-500">{order.delivery_reference}</Text>
          ) : null}
          {order.notes ? (
            <Text className="mt-2 text-sm text-neutral-500">Nota: {order.notes}</Text>
          ) : null}
        </Card>

        <Card className="mt-4">
          <Text className="mb-2 text-base font-semibold text-neutral-900">Cobro</Text>
          {(order.order_items ?? []).map((line) => (
            <View key={line.id} className="flex-row justify-between py-0.5">
              <Text className="flex-1 pr-3 text-sm text-neutral-600">
                {line.quantity}× {line.product_name}
              </Text>
              <Text className="text-sm text-neutral-700">{formatMoney(line.line_total)}</Text>
            </View>
          ))}
          <View className="mt-3 border-t border-neutral-200 pt-3">
            <PaymentSummary
              subtotal={order.subtotal}
              deliveryFee={order.delivery_fee}
              total={order.total}
              paymentMethod={order.payment_method}
              cashReceived={order.cash_received}
              changeAmount={order.change_amount}
            />
          </View>
        </Card>

        {error ? <Text className="mt-3 text-sm text-red-600">{error}</Text> : null}

        <Button
          title="Marcar como entregado"
          onPress={onDeliver}
          loading={delivering}
          className="mt-5"
        />
        <View className="h-8" />
      </View>
    </Screen>
  );
}
