import '../../global.css';
import 'react-native-reanimated';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { loadStoredApiBaseUrl } from '@/lib/apiBaseUrl';
import { useAuthStore } from '@/stores/authStore';

SplashScreen.preventAutoHideAsync().catch(() => {
  // La splash puede no estar disponible (p. ej. en web).
});

export { ErrorBoundary } from 'expo-router';

export default function RootLayout() {
  const status = useAuthStore((state) => state.status);
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    void (async () => {
      // La URL manual (si existe) debe estar lista antes de la primera petición.
      await loadStoredApiBaseUrl();
      await initialize();
    })();
  }, [initialize]);

  useEffect(() => {
    if (status !== 'initializing') {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [status]);

  if (status === 'initializing') {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="not-supported" />
      </Stack>
    </SafeAreaProvider>
  );
}
