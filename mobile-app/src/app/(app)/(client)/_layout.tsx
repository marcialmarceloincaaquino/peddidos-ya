import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { cartItemCount, useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';

export default function ClientTabsLayout() {
  const profile = useAuthStore((state) => state.profile);
  const items = useCartStore((state) => state.items);
  const count = cartItemCount(items);

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center bg-neutral-50">
        <ActivityIndicator color="#ea580c" />
      </View>
    );
  }

  if (profile.role !== 'cliente') {
    return (
      <Redirect
        href={profile.role === 'repartidor' ? '/driver-available' : '/not-supported'}
      />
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
        name="client-home"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="storefront-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="client-orders"
        options={{
          title: 'Pedidos',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="client-cart"
        options={{
          title: 'Carrito',
          tabBarBadge: count > 0 ? count : undefined,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cart-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="client-profile"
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
