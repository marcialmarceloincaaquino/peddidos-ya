import { Ionicons } from '@expo/vector-icons';
import { USER_ROLE_LABELS } from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useAuthStore } from '@/stores/authStore';

const DEMO_PASSWORD = 'demo1234';

const DEMO_USERS = {
  cliente: { email: 'cliente@demo.local', title: 'Entrar como cliente', icon: 'fast-food-outline' },
  repartidor: {
    email: 'repartidor@demo.local',
    title: 'Entrar como repartidor',
    icon: 'bicycle-outline',
  },
} as const;

export default function RoleSelectScreen() {
  const signIn = useAuthStore((state) => state.signIn);
  const [loadingRole, setLoadingRole] = useState<'cliente' | 'repartidor' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onQuickLogin = async (role: 'cliente' | 'repartidor') => {
    setLoadingRole(role);
    setError(null);
    try {
      await signIn(DEMO_USERS[role].email, DEMO_PASSWORD);
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <Screen scroll>
      <View className="px-6 pt-14">
        <Text className="text-3xl font-bold text-neutral-900">Pedidos Ya</Text>
        <Text className="mt-2 text-base text-neutral-500">
          Elige cómo querés probar la app con los datos de `seed.sql`.
        </Text>

        <View className="mt-8 gap-4">
          {(['cliente', 'repartidor'] as const).map((role) => (
            <Pressable
              key={role}
              onPress={() => void onQuickLogin(role)}
              disabled={loadingRole !== null}
              className="active:opacity-80"
            >
              <Card className="flex-row items-center">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-100">
                  <Ionicons name={DEMO_USERS[role].icon} size={24} color="#ea580c" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-base font-semibold text-neutral-900">
                    {DEMO_USERS[role].title}
                  </Text>
                  <Text className="mt-0.5 text-xs text-neutral-500">
                    {USER_ROLE_LABELS[role]} · {DEMO_USERS[role].email}
                  </Text>
                </View>
                {loadingRole === role ? (
                  <ActivityIndicator color="#ea580c" />
                ) : (
                  <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                )}
              </Card>
            </Pressable>
          ))}
        </View>

        {error ? (
          <View className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3">
            <Text className="text-sm text-red-700">{error}</Text>
          </View>
        ) : null}

        <Button
          title="Iniciar sesión con email"
          variant="secondary"
          onPress={() => router.push('/login')}
          className="mt-8"
        />

        <Text className="mt-8 text-center text-xs leading-5 text-neutral-400">
          Demo: cliente@demo.local y repartidor@demo.local{'\n'}Contraseña: {DEMO_PASSWORD}
        </Text>
      </View>
    </Screen>
  );
}
