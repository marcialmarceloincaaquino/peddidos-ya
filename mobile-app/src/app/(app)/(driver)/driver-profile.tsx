import {
  USER_ROLE_LABELS,
  VEHICLE_TYPE_LABELS,
  type DriverProfileRow,
} from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { fetchDriverProfile } from '@/services/drivers';
import { useAuthStore } from '@/stores/authStore';

export default function DriverProfileScreen() {
  const profile = useAuthStore((state) => state.profile);
  const session = useAuthStore((state) => state.session);
  const signOut = useAuthStore((state) => state.signOut);

  const [driver, setDriver] = useState<DriverProfileRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    let active = true;

    fetchDriverProfile(profile.id)
      .then((data) => {
        if (active) setDriver(data);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'No se pudo cargar el perfil.');
      });

    return () => {
      active = false;
    };
  }, [profile]);

  const onSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-2xl font-bold text-neutral-900">Mi perfil</Text>

        <Card className="mt-5">
          <Text className="text-lg font-semibold text-neutral-900">
            {profile?.full_name ?? 'Repartidor'}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {profile ? USER_ROLE_LABELS[profile.role] : ''}
          </Text>
          <Text className="mt-2 text-sm text-neutral-600">{session?.user.email ?? '—'}</Text>
          <Text className="mt-1 text-sm text-neutral-600">{profile?.phone ?? 'Sin teléfono'}</Text>
        </Card>

        {driver ? (
          <Card className="mt-4">
            <View className="flex-row justify-between py-1">
              <Text className="text-sm text-neutral-500">Vehículo</Text>
              <Text className="text-sm font-medium text-neutral-800">
                {VEHICLE_TYPE_LABELS[driver.vehicle_type]}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text className="text-sm text-neutral-500">Calificación</Text>
              <Text className="text-sm font-medium text-neutral-800">
                ★ {driver.rating.toFixed(1)}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text className="text-sm text-neutral-500">Verificación</Text>
              <Text
                className={`text-sm font-medium ${
                  driver.is_verified ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {driver.is_verified ? 'Verificado' : 'Pendiente'}
              </Text>
            </View>
            <View className="flex-row justify-between py-1">
              <Text className="text-sm text-neutral-500">Disponibilidad</Text>
              <Text className="text-sm font-medium text-neutral-800">
                {driver.is_available ? 'Disponible' : 'Desconectado'}
              </Text>
            </View>
          </Card>
        ) : null}

        {error ? <Text className="mt-3 text-sm text-red-600">{error}</Text> : null}

        <Button title="Cerrar sesión" variant="secondary" onPress={onSignOut} className="mt-6" />
      </View>
    </Screen>
  );
}
