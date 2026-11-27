import { Ionicons } from '@expo/vector-icons';
import type { NearbyMerchant } from '@pedidos-ya/shared';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { MerchantCard } from '@/components/merchant/MerchantCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useLocation } from '@/hooks/useLocation';
import { fetchNearbyMerchants } from '@/services/merchants';
import { useAuthStore } from '@/stores/authStore';
import { cartItemCount, useCartStore } from '@/stores/cartStore';

export default function ClientHomeScreen() {
  const profile = useAuthStore((state) => state.profile);
  const items = useCartStore((state) => state.items);
  const count = cartItemCount(items);

  const { coords, loading: locationLoading, error: locationError, refresh } = useLocation();
  const [merchants, setMerchants] = useState<NearbyMerchant[]>([]);
  const [loadingMerchants, setLoadingMerchants] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!coords) return undefined;

    let active = true;
    setLoadingMerchants(true);

    fetchNearbyMerchants(coords)
      .then((data) => {
        if (!active) return;
        setMerchants(data);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'No se pudieron cargar los comercios.');
      })
      .finally(() => {
        if (active) setLoadingMerchants(false);
      });

    return () => {
      active = false;
    };
  }, [coords]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return merchants;
    return merchants.filter((merchant) => merchant.name.toLowerCase().includes(term));
  }, [merchants, query]);

  const firstName = profile?.full_name.split(' ')[0] ?? '';

  return (
    <Screen scroll>
      <View className="px-5 pt-6">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-4">
            <Text className="text-sm text-neutral-500">Hola{firstName ? `, ${firstName}` : ''}</Text>
            <Text className="mt-1 text-2xl font-bold text-neutral-900">¿Qué querés comer hoy?</Text>
          </View>
          <Pressable
            onPress={() => router.push('/client-cart')}
            className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm"
          >
            <Ionicons name="cart-outline" size={22} color="#ea580c" />
            {count > 0 ? (
              <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1">
                <Text className="text-[10px] font-bold text-white">{count}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <View className="mt-5">
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar comercio..."
            className="mb-0"
          />
        </View>

        {locationLoading ? (
          <View className="items-center py-16">
            <ActivityIndicator color="#ea580c" />
            <Text className="mt-3 text-sm text-neutral-500">Buscando tu ubicación...</Text>
          </View>
        ) : null}

        {!locationLoading && locationError ? (
          <View className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <Text className="text-sm text-amber-800">{locationError}</Text>
            <Button title="Reintentar" variant="secondary" onPress={() => void refresh()} className="mt-3" />
          </View>
        ) : null}

        {error ? <Text className="mt-4 text-sm text-red-600">{error}</Text> : null}

        {!locationLoading && coords ? (
          <>
            <View className="mb-3 mt-6 flex-row items-center justify-between">
              <Text className="text-base font-semibold text-neutral-900">Cerca de vos</Text>
              {loadingMerchants ? <ActivityIndicator size="small" color="#ea580c" /> : null}
            </View>

            {filtered.length === 0 && !loadingMerchants ? (
              <EmptyState
                title="No hay comercios cerca"
                description="Probá ampliar la búsqueda o volver a intentar en unos minutos."
              />
            ) : (
              filtered.map((merchant) => (
                <MerchantCard
                  key={merchant.id}
                  merchant={merchant}
                  onPress={() =>
                    router.push({ pathname: '/merchant/[id]', params: { id: merchant.id } })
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
