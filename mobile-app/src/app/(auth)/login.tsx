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
      setError('Ingresa tu email y contraseña.');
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

  const fillDemo = () => {
    setEmail('cliente@pedidosya.local');
    setPassword('Demo1234!');
  };

  return (
    <Screen scroll>
      <View className="px-6 pt-12">
        <Text className="text-3xl font-bold text-neutral-900">Pedidos Ya</Text>
        <Text className="mt-2 text-base text-neutral-500">
          Inicia sesión para pedir o repartir en tu ciudad.
        </Text>

        <View className="mt-8">
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="tu@email.com"
          />
          <TextField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
          />

          {error ? <Text className="mb-3 text-sm text-red-600">{error}</Text> : null}

          <Button title="Ingresar" onPress={onSubmit} loading={loading} />

          <Pressable onPress={fillDemo} className="mt-4">
            <Text className="text-center text-sm text-brand-600">
              Usar credenciales demo (cliente)
            </Text>
          </Pressable>

          <Link href="/register" asChild>
            <Pressable className="mt-8">
              <Text className="text-center text-sm text-neutral-600">
                ¿No tienes cuenta?{' '}
                <Text className="font-semibold text-brand-600">Regístrate</Text>
              </Text>
            </Pressable>
          </Link>

          <Text className="mt-8 text-center text-xs text-neutral-400">
            Repartidor demo: repartidor@pedidosya.local · Comercio y admin usan el panel web.
          </Text>
        </View>
      </View>
    </Screen>
  );
}
