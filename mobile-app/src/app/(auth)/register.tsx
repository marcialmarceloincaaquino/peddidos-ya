import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useAuthStore } from '@/stores/authStore';

type SignupRole = 'cliente' | 'repartidor';

export default function RegisterScreen() {
  const signUp = useAuthStore((state) => state.signUp);
  const [role, setRole] = useState<SignupRole>('cliente');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const onSubmit = async () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Completa tu nombre, un email válido y una contraseña de al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        role,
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
          Elige cómo vas a usar Pedidos Ya.
        </Text>

        <View className="mt-6 flex-row gap-3">
          {(['cliente', 'repartidor'] as const).map((option) => (
            <Pressable
              key={option}
              onPress={() => setRole(option)}
              className={`flex-1 rounded-xl border px-4 py-3 ${
                role === option
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-neutral-300 bg-white'
              }`}
            >
              <Text
                className={`text-center text-sm font-semibold ${
                  role === option ? 'text-brand-700' : 'text-neutral-600'
                }`}
              >
                {option === 'cliente' ? 'Quiero pedir' : 'Quiero repartir'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="mt-6">
          <TextField label="Nombre completo" value={fullName} onChangeText={setFullName} />
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextField
            label="Teléfono"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="Opcional"
          />
          <TextField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            hint="Mínimo 6 caracteres."
          />

          {error ? <Text className="mb-3 text-sm text-red-600">{error}</Text> : null}
          {message ? <Text className="mb-3 text-sm text-emerald-700">{message}</Text> : null}

          <Button
            title={role === 'repartidor' ? 'Crear cuenta de repartidor' : 'Crear cuenta'}
            onPress={onSubmit}
            loading={loading}
          />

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
