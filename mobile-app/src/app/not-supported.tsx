import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useAuthStore } from '@/stores/authStore';

export default function NotSupportedScreen() {
  const signOut = useAuthStore((state) => state.signOut);

  const onSignOut = async () => {
    await signOut();
    router.replace('/role-select');
  };

  return (
    <Screen>
      <View className="flex-1 items-center justify-center px-8">
        <Text className="text-center text-xl font-bold text-neutral-900">
          Esta app es para clientes y repartidores
        </Text>
        <Text className="mt-3 text-center text-sm text-neutral-500">
          Los comercios y administradores gestionan pedidos desde el panel web.
        </Text>
        <Button title="Cerrar sesión" variant="secondary" onPress={onSignOut} className="mt-8 px-8" />
        <Pressable onPress={() => router.replace('/')} className="mt-4">
          <Text className="text-sm text-brand-600">Volver</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
