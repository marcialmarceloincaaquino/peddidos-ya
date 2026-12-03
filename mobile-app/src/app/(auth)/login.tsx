import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useAuthStore } from '@/stores/authStore';

export default function LoginScreen() {
  const signIn = useAuthStore((state) => state.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll>
      <View className="px-6 pt-12">
        <Text className="text-3xl font-bold text-neutral-900">Peddidos Llallagua - Norte Potosí</Text>
        <Text className="mt-2 text-base text-neutral-500">
          Pedí a domicilio en Llallagua.
        </Text>

        <View className="mt-8">
          <TextField
            label="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="tu@correo.com"
          />
          <TextField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            placeholder="••••••••"
          />

          {error ? <Text className="mb-3 text-sm text-red-600">{error}</Text> : null}

          <Button title="Iniciar sesión" onPress={() => void onSubmit()} loading={loading} />

          <Link href="/register" asChild>
            <Pressable className="mt-6">
              <Text className="text-center text-sm text-neutral-600">
                ¿No tenés cuenta?{' '}
                <Text className="font-semibold text-brand-600">Crear cuenta nueva</Text>
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </Screen>
  );
}
