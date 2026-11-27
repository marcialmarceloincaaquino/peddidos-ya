import type { AvailableOrder, DriverProfileRow } from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native';

import { AvailableOrderCard } from '@/components/driver/AvailableOrderCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useAvailableOrders } from '@/hooks/useAvailableOrders';
import { useLocation } from '@/hooks/useLocation';
import {
  acceptOrder,
  fetchDriverProfile,
  setDriverAvailability as updateDriverAvailability,
} from '@/services/drivers';
import { useAuthStore } from '@/stores/authStore';

export default function DriverAvailableScreen() {
  const profile = useAuthStore((state) => state.profile);
  const { coords, error: locationError } = useLocation({ watch: true });
  const { orders, loading, error, refresh } = useAvailableOrders(coords);

  const [driver, setDriver] = useState<DriverProfileRow | null>(null);
  const [available, setAvailable] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDriver = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await fetchDriverProfile(profile.id);
      setDriver(data);
      setAvailable(data?.is_available ?? false);
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'No se pudo cargar tu perfil de repartidor.',
      );
    }
  }, [profile]);

  useEffect(() => {
    void loadDriver();
  }, [loadDriver]);

  const onToggleAvailability = async (value: boolean) => {
    setUpdating(true);
    setActionError(null);
    try {
      await updateDriverAvailability(value);
      setAvailable(value);
      setDriver((previous) => (previous ? { ...previous, is_available: value } : previous));
      if (value) await refresh();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : 'No se pudo cambiar tu disponibilidad.',
      );
    } finally {
      setUpdating(false);
    }
  };

  const onAccept = async (order: AvailableOrder) => {
    setAcceptingId(order.id);
    setActionError(null);
    try {
      await acceptOrder(order.id);
      router.push('/driver-active');
      await refresh();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo aceptar el pedido.');
    } finally {
      setAcceptingId(null);
    }
  };

  const firstName = profile?.full_name.split(' ')[0] ?? '';

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-sm text-neutral-500">Hola{firstName ? `, ${firstName}` : ''}</Text>
        <Text className="mt-1 text-2xl font-bold text-neutral-900">Pedidos para repartir</Text>

        <Card className="mt-5 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-base font-semibold text-neutral-900">
              {available ? 'Estás disponible' : 'Estás desconectado'}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              {available
                ? 'Vas a recibir pedidos listos cerca de tu ubicación.'
                : 'Activá tu disponibilidad para ver pedidos.'}
            </Text>
          </View>
          {updating ? (
            <ActivityIndicator color="#ea580c" />
          ) : (
            <Switch
              value={available}
              onValueChange={onToggleAvailability}
              trackColor={{ false: '#e5e5e5', true: '#fdba74' }}
              thumbColor={available ? '#ea580c' : '#ffffff'}
            />
          )}
        </Card>

        {driver && !driver.is_verified ? (
          <View className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <Text className="text-sm text-amber-800">
              Tu cuenta todavía no está verificada. Un administrador debe aprobarla antes de que
              puedas aceptar pedidos.
            </Text>
          </View>
        ) : null}

        {locationError ? (
          <Text className="mt-3 text-sm text-amber-700">{locationError}</Text>
        ) : null}
        {error ? <Text className="mt-3 text-sm text-red-600">{error}</Text> : null}
        {actionError ? <Text className="mt-3 text-sm text-red-600">{actionError}</Text> : null}

        {!available ? (
          <EmptyState
            title="Ponete disponible"
            description="Activá el interruptor para ver los pedidos listos para recoger cerca de vos."
          />
        ) : loading ? (
          <View className="items-center py-16">
            <ActivityIndicator color="#ea580c" />
          </View>
        ) : orders.length === 0 ? (
          <EmptyState
            title="No hay pedidos disponibles"
            description="Te avisamos cuando un comercio tenga un pedido listo cerca."
            actionTitle="Actualizar"
            onAction={() => void refresh()}
          />
        ) : (
          <View className="mt-5">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-semibold text-neutral-900">
                Cerca de vos
              </Text>
              <Pressable onPress={() => void refresh()}>
                <Text className="text-sm text-brand-600">Actualizar</Text>
              </Pressable>
            </View>
            {orders.map((order) => (
              <AvailableOrderCard
                key={order.id}
                order={order}
                accepting={acceptingId === order.id}
                onAccept={onAccept}
              />
            ))}
          </View>
        )}

        {driver && !available ? (
          <Button
            title="Recargar perfil"
            variant="ghost"
            onPress={() => void loadDriver()}
            className="mt-2"
          />
        ) : null}

        <View className="h-8" />
      </View>
    </Screen>
  );
}
