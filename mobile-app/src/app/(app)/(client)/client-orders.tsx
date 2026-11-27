import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { OrderCard } from '@/components/orders/OrderCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useCustomerOrders } from '@/hooks/useCustomerOrders';
import { useAuthStore } from '@/stores/authStore';

export default function ClientOrdersScreen() {
  const profile = useAuthStore((state) => state.profile);
  const { orders, loading, error, refresh } = useCustomerOrders(profile?.id);

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <Text className="text-2xl font-bold text-neutral-900">Mis pedidos</Text>
        <Text className="mt-1 text-sm text-neutral-500">
          Seguí el estado de tus pedidos en tiempo real.
        </Text>

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator color="#ea580c" />
          </View>
        ) : null}

        {error ? <Text className="mt-4 text-sm text-red-600">{error}</Text> : null}

        {!loading && orders.length === 0 ? (
          <EmptyState
            title="Todavía no hiciste pedidos"
            description="Cuando hagas tu primer pedido lo vas a ver acá."
            actionTitle="Ver comercios"
            onAction={() => router.push('/client-home')}
          />
        ) : null}

        <View className="mt-6">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onPress={() => router.push({ pathname: '/order/[id]', params: { id: order.id } })}
            />
          ))}
        </View>

        {orders.length > 0 ? (
          <Text onPress={() => void refresh()} className="mb-8 mt-2 text-center text-sm text-brand-600">
            Actualizar
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
