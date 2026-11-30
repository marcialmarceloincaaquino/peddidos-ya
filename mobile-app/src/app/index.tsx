import { Redirect } from 'expo-router';

import { useAuthStore } from '@/stores/authStore';

export default function IndexScreen() {
  const status = useAuthStore((state) => state.status);
  const profile = useAuthStore((state) => state.profile);

  if (status === 'unauthenticated') return <Redirect href="/role-select" />;
  if (!profile) return null;

  if (profile.role === 'cliente') return <Redirect href="/client-home" />;
  if (profile.role === 'repartidor') return <Redirect href="/driver-available" />;

  return <Redirect href="/not-supported" />;
}
