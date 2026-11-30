import { Ionicons } from '@expo/vector-icons';
import type { StoreProduct, StoreSummary } from '@pedidos-ya/shared';
import { formatMoney } from '@pedidos-ya/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { ProductCard } from '@/components/merchant/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { fetchStore, fetchStoreProducts } from '@/services/api/stores';
import { cartItemCount, cartSubtotal, useCartStore } from '@/stores/cartStore';

export default function MerchantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const merchantId = Array.isArray(id) ? id[0] : id;

  const [store, setStore] = useState<StoreSummary | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const addItem = useCartStore((state) => state.addItem);
  const items = useCartStore((state) => state.items);
  const count = cartItemCount(items);
  const subtotal = cartSubtotal(items);

  useEffect(() => {
    if (!merchantId) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    Promise.all([fetchStore(merchantId), fetchStoreProducts(merchantId)])
      .then(([storeData, productData]) => {
        if (!active) return;
        setStore(storeData);
        setProducts(productData);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'No se pudo cargar el comercio.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [merchantId]);

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#ea580c" />
        </View>
      </Screen>
    );
  }

  if (!store) {
    return (
      <Screen>
        <View className="px-5 pt-6">
          <Button title="Volver" variant="ghost" onPress={() => router.back()} className="self-start px-0" />
          <EmptyState title="Comercio no disponible" description={error ?? undefined} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View className="px-5 pt-4">
        <Pressable onPress={() => router.back()} className="mb-3 flex-row items-center">
          <Ionicons name="chevron-back" size={20} color="#ea580c" />
          <Text className="text-sm font-medium text-brand-600">Volver</Text>
        </Pressable>

        <View className="rounded-2xl border border-neutral-200 bg-white p-5">
          <Text className="text-2xl font-bold text-neutral-900">{store.name}</Text>
          {store.description ? (
            <Text className="mt-2 text-sm text-neutral-500">{store.description}</Text>
          ) : null}
          <Text className="mt-3 text-sm text-neutral-600">{store.address_line}</Text>
          <Text className="mt-1 text-sm text-neutral-500">
            Envío {formatMoney(store.delivery_fee)} · {store.is_open ? 'Abierto' : 'Cerrado'}
          </Text>
        </View>

        <Text className="mb-3 mt-6 text-base font-semibold text-neutral-900">Menú</Text>

        {products.length === 0 ? (
          <EmptyState title="Sin productos disponibles" />
        ) : (
          products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={(selected) =>
                addItem(selected, {
                  id: store.id,
                  name: store.name,
                  delivery_fee: store.delivery_fee,
                  latitude: store.latitude,
                  longitude: store.longitude,
                })
              }
            />
          ))
        )}

        {count > 0 ? (
          <Pressable
            onPress={() => router.push('/client-cart')}
            className="mt-2 flex-row items-center justify-between rounded-2xl bg-brand-600 px-5 py-4 active:opacity-90"
          >
            <View>
              <Text className="text-sm font-medium text-brand-100">
                {count} {count === 1 ? 'producto' : 'productos'}
              </Text>
              <Text className="text-base font-semibold text-white">Ver carrito</Text>
            </View>
            <Text className="text-base font-semibold text-white">{formatMoney(subtotal)}</Text>
          </Pressable>
        ) : null}

        <View className="h-8" />
      </View>
    </Screen>
  );
}
