import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  PAYMENT_METHOD_LABELS,
  findLallaguaZone,
  formatMoney,
  type ApiOrder,
  type Coordinates,
} from '@pedidos-ya/shared';
import { router, useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { OrderMap, type MapPoint } from '@/components/maps/OrderMap';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { updateDriverLocation } from '@/services/api/drivers';
import { fetchOrders, updateOrderStatus } from '@/services/api/orders';
import { useAuthStore } from '@/stores/authStore';

const LOCATION_PUBLISH_INTERVAL_MS = 10_000;

export default function DriverActiveScreen() {
  const profile = useAuthStore((state) => state.profile);

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deliveringId, setDeliveringId] = useState<string | null>(null);
  const [driverCoords, setDriverCoords] = useState<Coordinates | null>(null);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const lastPublishedAt = useRef(0);

  /** Publica la posición del repartidor para el seguimiento en vivo del cliente. */
  const publishLocation = useCallback(
    (next: Coordinates) => {
      if (!profile) return;

      const now = Date.now();
      if (now - lastPublishedAt.current < LOCATION_PUBLISH_INTERVAL_MS) return;
      lastPublishedAt.current = now;

      void updateDriverLocation(profile.id, next).catch(() => {
        // Una posición perdida no debe interrumpir la entrega en curso.
      });
    },
    [profile],
  );

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      let subscription: Location.LocationSubscription | null = null;

      void (async () => {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (cancelled) return;

          if (status !== 'granted') {
            setLocationStatus(
              'Sin permiso de ubicación: el cliente no verá tu posición en vivo.',
            );
            return;
          }

          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });
          if (cancelled) return;

          const initial = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setDriverCoords(initial);
          publishLocation(initial);
          setLocationStatus('Compartiendo tu ubicación en tiempo real.');

          subscription = await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.High, distanceInterval: 5 },
            (update) => {
              const next = {
                latitude: update.coords.latitude,
                longitude: update.coords.longitude,
              };
              setDriverCoords(next);
              publishLocation(next);
            },
            () =>
              setLocationStatus(
                'El GPS reportó un error. Salí y volvé a entrar para reintentar.',
              ),
          );

          if (cancelled) {
            subscription.remove();
            subscription = null;
          }
        } catch (cause) {
          if (!cancelled) {
            setLocationStatus(
              cause instanceof Error ? cause.message : 'No se pudo activar el GPS.',
            );
          }
        }
      })();

      return () => {
        cancelled = true;
        subscription?.remove();
      };
    }, [publishLocation]),
  );

  const refresh = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await fetchOrders({ driverId: profile.id, status: ['en_camino'] });
      setOrders(data);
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

  const onDeliver = async (order: ApiOrder) => {
    setDeliveringId(order.id);
    setError(null);
    try {
      await updateOrderStatus(order.id, { status: 'entregado' });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo finalizar el pedido.');
    } finally {
      setDeliveringId(null);
    }
  };

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-2xl font-bold text-neutral-900">Pedido en curso</Text>
        <Text className="mt-1 text-sm text-neutral-500">
          Los pedidos que tomaste y todavía no entregaste.
        </Text>
        {locationStatus ? (
          <Text className="mt-2 text-xs text-neutral-500">{locationStatus}</Text>
        ) : null}

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator color="#ea580c" />
          </View>
        ) : null}

        {error ? <Text className="mt-4 text-sm text-red-600">{error}</Text> : null}

        {!loading && orders.length === 0 ? (
          <EmptyState
            title="No tenés pedidos en curso"
            description="Tomá un pedido disponible para empezar."
            actionTitle="Ver disponibles"
            onAction={() => router.push('/driver-available')}
          />
        ) : null}

        <View className="mt-4">
          {orders.map((order) => {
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
            if (driverCoords) {
              points.push({
                latitude: driverCoords.latitude,
                longitude: driverCoords.longitude,
                title: 'Tu ubicación',
                color: '#ea580c',
              });
            }

            return (
              <Card key={order.id} className="mb-3">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-base font-semibold text-neutral-900">
                      {order.store_name ?? 'Comercio'}
                    </Text>
                    <Text className="mt-1 text-xs text-neutral-400">
                      {PAYMENT_METHOD_LABELS[order.payment_method]}
                    </Text>
                  </View>
                  <Badge
                    label={ORDER_STATUS_LABELS[order.status]}
                    tone={ORDER_STATUS_TONE[order.status]}
                  />
                </View>

                {order.delivery_zone ? (
                  <Text className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-700">
                    {findLallaguaZone(order.delivery_zone)?.label ?? order.delivery_zone}
                  </Text>
                ) : null}
                <Text className="mt-2 text-sm text-neutral-600">
                  Entregar en: {order.delivery_address}
                </Text>
                {order.delivery_reference ? (
                  <Text className="mt-1 text-sm text-neutral-500">
                    Referencia: {order.delivery_reference}
                  </Text>
                ) : null}
                <Text className="mt-1 text-sm text-neutral-600">
                  Cobrar: {formatMoney(order.total)}
                </Text>

                <View className="mt-3">
                  <OrderMap points={points} height={170} />
                </View>

                <Button
                  title="Marcar como entregado"
                  loading={deliveringId === order.id}
                  onPress={() => void onDeliver(order)}
                  className="mt-4"
                />
              </Card>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}
