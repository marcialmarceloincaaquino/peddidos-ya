import { Ionicons } from '@expo/vector-icons';
import type { StoreSummary } from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { MerchantCard } from '@/components/merchant/MerchantCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { fetchStores } from '@/services/api/stores';
import { useAuthStore } from '@/stores/authStore';
import { cartItemCount, useCartStore } from '@/stores/cartStore';

export default function ClientHomeScreen() {
  const profile = useAuthStore((state) => state.profile);
  const items = useCartStore((state) => state.items);
  const count = cartItemCount(items);

  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadStores = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchStores();
      setStores(data);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar los comercios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return stores;
    return stores.filter((store) => store.name.toLowerCase().includes(term));
  }, [stores, query]);

  const firstName = profile?.full_name.split(' ')[0] ?? '';

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 pr-1">
            <Text className="text-sm text-neutral-500">Hola{firstName ? `, ${firstName}` : ''}</Text>
            <Text className="mt-1 text-2xl font-bold text-neutral-900">¿Qué querés comer hoy?</Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => router.push('/client-profile')}
              accessibilityLabel="Configuración"
              className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:opacity-80"
            >
              <Ionicons name="settings-outline" size={21} color="#525252" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/client-cart')}
              accessibilityLabel="Carrito"
              className="relative h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:opacity-80"
            >
              <Ionicons name="cart-outline" size={22} color="#ea580c" />
              {count > 0 ? (
                <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1">
                  <Text className="text-[10px] font-bold text-white">{count}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>

        <View className="mt-5">
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar comercio..."
            className="mb-0"
          />
        </View>

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator color="#ea580c" />
            <Text className="mt-3 text-sm text-neutral-500">Cargando comercios...</Text>
          </View>
        ) : null}

        {error ? (
          <View className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
            <Text className="text-sm text-red-700">{error}</Text>
            <Pressable onPress={() => void loadStores()} className="mt-2">
              <Text className="text-sm font-semibold text-brand-600">Reintentar</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && !error ? (
          <>
            <View className="mb-3 mt-6 flex-row items-center justify-between">
              <Text className="text-base font-semibold text-neutral-900">Comercios disponibles</Text>
              <Text className="text-xs text-neutral-400">{filtered.length} resultados</Text>
            </View>

            {filtered.length === 0 ? (
              <EmptyState
                title="No hay comercios"
                description="Probá con otro nombre o volvé a intentar en unos minutos."
              />
            ) : (
              filtered.map((store) => (
                <MerchantCard
                  key={store.id}
                  merchant={store}
                  onPress={() =>
                    router.push({ pathname: '/merchant/[id]', params: { id: store.id } })
                  }
                />
              ))
            )}
          </>
        ) : null}
      </View>
    </Screen>
  );
}
