import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuthStore } from '@/stores/authStore';

export default function DriverTabsLayout() {
  const profile = useAuthStore((state) => state.profile);

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-50">
        <ActivityIndicator color="#ea580c" />
      </View>
    );
  }

  if (profile.role !== 'repartidor') {
    return (
      <Redirect href={profile.role === 'cliente' ? '/client-home' : '/not-supported'} />
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#ea580c',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: { backgroundColor: '#ffffff', borderTopColor: '#e5e5e5' },
      }}
    >
      <Tabs.Screen
        name="driver-available"
        options={{
          title: 'Disponibles',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="navigate-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="driver-active"
        options={{
          title: 'En curso',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bicycle-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="driver-profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" color={color as string} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
