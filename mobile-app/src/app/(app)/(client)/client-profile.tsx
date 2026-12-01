import { USER_ROLE_LABELS } from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import {
  getApiBaseUrl,
  resetStoredApiBaseUrl,
  saveStoredApiBaseUrl,
} from '@/lib/apiBaseUrl';
import { useAuthStore } from '@/stores/authStore';

export default function ClientProfileScreen() {
  const profile = useAuthStore((state) => state.profile);
  const email = useAuthStore((state) => state.session?.user.email);
  const signOut = useAuthStore((state) => state.signOut);

  const [apiUrl, setApiUrl] = useState('');
  const [apiStatus, setApiStatus] = useState<string | null>(null);
  const [savingApiUrl, setSavingApiUrl] = useState(false);

  useEffect(() => {
    setApiUrl(getApiBaseUrl());
  }, []);

  const onSignOut = async () => {
    await signOut();
    router.replace('/role-select');
  };

  const onSaveApiUrl = async () => {
    setSavingApiUrl(true);
    setApiStatus(null);

    try {
      const saved = await saveStoredApiBaseUrl(apiUrl);
      setApiUrl(saved);
      setApiStatus('URL guardada. Se usará en las próximas peticiones.');
    } catch {
      setApiStatus('No se pudo guardar la URL en este dispositivo.');
    } finally {
      setSavingApiUrl(false);
    }
  };

  const onResetApiUrl = async () => {
    setSavingApiUrl(true);
    setApiStatus(null);

    try {
      const restored = await resetStoredApiBaseUrl();
      setApiUrl(restored);
      setApiStatus('URL restaurada desde EXPO_PUBLIC_API_URL.');
    } catch {
      setApiStatus('No se pudo restaurar la URL.');
    } finally {
      setSavingApiUrl(false);
    }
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
            {profile?.full_name ?? 'Usuario'}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {profile ? USER_ROLE_LABELS[profile.role] : ''}
          </Text>
        </Card>

        <Card className="mt-4 gap-3">
          <View>
            <Text className="text-xs uppercase text-neutral-400">Teléfono</Text>
            <Text className="mt-0.5 text-sm text-neutral-800">{profile?.phone ?? 'Sin registrar'}</Text>
          </View>
          <View>
            <Text className="text-xs uppercase text-neutral-400">Email</Text>
            <Text className="mt-0.5 text-sm text-neutral-800">{email ?? '—'}</Text>
          </View>
        </Card>

        <Card className="mt-4">
          <Text className="text-sm font-semibold text-neutral-900">Servidor de la API</Text>
          <Text className="mt-1 text-xs text-neutral-500">
            Por defecto se usa EXPO_PUBLIC_API_URL. Podés cambiarla manualmente si probás contra
            otro backend.
          </Text>

          <TextField
            value={apiUrl}
            onChangeText={setApiUrl}
            placeholder="https://mi-backend.vercel.app"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            containerClassName="mt-3 mb-0"
          />

          {apiStatus ? (
            <Text className="mt-2 text-xs text-neutral-600">{apiStatus}</Text>
          ) : null}

          <View className="mt-3 flex-row gap-3">
            <Button
              title="Guardar"
              onPress={onSaveApiUrl}
              loading={savingApiUrl}
              className="flex-1"
            />
            <Button
              title="Restaurar"
              variant="secondary"
              onPress={onResetApiUrl}
              disabled={savingApiUrl}
              className="flex-1"
            />
          </View>
        </Card>

        <Button title="Cerrar sesión" variant="secondary" onPress={onSignOut} className="mt-6" />
      </View>
    </Screen>
  );
}
