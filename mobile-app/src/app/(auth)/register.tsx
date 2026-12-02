import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useAuthStore } from '@/stores/authStore';

export default function RegisterScreen() {
  const signUp = useAuthStore((state) => state.signUp);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    if (!fullName.trim()) {
      setError('Ingresá tu nombre completo.');
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Ingresá un correo electrónico válido.');
      return;
    }
    if (!phone.trim()) {
      setError('Ingresá tu número de teléfono.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role: 'cliente',
      });
      router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo crear la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll>
      <View className="px-6 pt-10">
        <Text className="text-2xl font-bold text-neutral-900">Crear cuenta</Text>
        <Text className="mt-2 text-sm text-neutral-500">
          Registrate para pedir a domicilio en Llallagua.
        </Text>

        <View className="mt-6">
          <TextField
            label="Nombre completo"
            value={fullName}
            onChangeText={setFullName}
            autoComplete="name"
            placeholder="Ej: María Quispe"
          />
          <TextField
            label="Teléfono"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="Ej: 71234567"
          />
          <TextField
            label="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            placeholder="tu@correo.com"
          />
          <TextField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            hint="Mínimo 6 caracteres."
            placeholder="••••••••"
          />
          <TextField
            label="Repetir contraseña"
            value={passwordConfirm}
            onChangeText={setPasswordConfirm}
            secureTextEntry
            autoComplete="new-password"
            placeholder="••••••••"
          />

          {error ? <Text className="mb-3 text-sm text-red-600">{error}</Text> : null}

          <Button title="Crear mi cuenta" onPress={() => void onSubmit()} loading={loading} />

          <Link href="/login" asChild>
            <Pressable className="mt-8">
              <Text className="text-center text-sm text-neutral-600">
                Ya tengo cuenta ·{' '}
                <Text className="font-semibold text-brand-600">Iniciar sesión</Text>
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </Screen>
  );
}
