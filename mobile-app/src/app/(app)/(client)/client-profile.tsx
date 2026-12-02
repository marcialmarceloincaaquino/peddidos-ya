import { USER_ROLE_LABELS } from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useAuthStore } from '@/stores/authStore';

export default function ClientProfileScreen() {
  const profile = useAuthStore((state) => state.profile);
  const email = useAuthStore((state) => state.session?.user.email);
  const signOut = useAuthStore((state) => state.signOut);

  const onSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const initials = (profile?.full_name ?? '?')
    .split(' ')
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-2xl font-bold text-neutral-900">Mi perfil</Text>

        <Card className="mt-5 items-center py-6">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-brand-100">
            <Text className="text-xl font-bold text-brand-700">{initials}</Text>
          </View>
          <Text className="mt-3 text-lg font-semibold text-neutral-900">
            {profile?.full_name ?? 'Cliente'}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {profile ? USER_ROLE_LABELS[profile.role] : ''}
          </Text>
        </Card>

        <Card className="mt-4 gap-3">
          <View>
            <Text className="text-xs uppercase text-neutral-400">Teléfono</Text>
            <Text className="mt-0.5 text-sm text-neutral-800">
              {profile?.phone ?? 'Sin registrar'}
            </Text>
          </View>
          <View>
            <Text className="text-xs uppercase text-neutral-400">Correo</Text>
            <Text className="mt-0.5 text-sm text-neutral-800">{email ?? '—'}</Text>
          </View>
        </Card>

        <Button title="Cerrar sesión" variant="secondary" onPress={onSignOut} className="mt-6" />
      </View>
    </Screen>
  );
}
