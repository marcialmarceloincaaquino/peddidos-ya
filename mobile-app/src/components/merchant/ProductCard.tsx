import { formatMoney, type StoreProduct } from '@pedidos-ya/shared';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';

interface ProductCardProps {
  product: StoreProduct;
  onAdd: (product: StoreProduct) => void;
}

export function ProductCard({ product, onAdd }: ProductCardProps) {
  return (
    <View className="mb-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-semibold text-neutral-900">{product.name}</Text>
          {product.description ? (
            <Text className="mt-1 text-sm text-neutral-500">{product.description}</Text>
          ) : null}
          <Text className="mt-2 text-base font-semibold text-brand-700">
            {formatMoney(product.price)}
          </Text>
        </View>
        <Button title="Agregar" onPress={() => onAdd(product)} className="px-4 py-2" />
      </View>
    </View>
  );
}
