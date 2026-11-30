import { USER_ROLE_LABELS } from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useAuthStore } from '@/stores/authStore';

export default function DriverProfileScreen() {
  const profile = useAuthStore((state) => state.profile);
  const session = useAuthStore((state) => state.session);
  const signOut = useAuthStore((state) => state.signOut);

  const onSignOut = async () => {
    await signOut();
    router.replace('/role-select');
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

        <Card className="mt-4">
          <Text className="text-sm text-neutral-500">
            Esta vista usa el usuario de `seed.sql` y el API REST del backend. Los datos de
            vehículo y calificación se gestionan en fases posteriores.
          </Text>
        </Card>

        <Button title="Cerrar sesión" variant="secondary" onPress={() => void onSignOut()} className="mt-6" />
      </View>
    </Screen>
  );
}
