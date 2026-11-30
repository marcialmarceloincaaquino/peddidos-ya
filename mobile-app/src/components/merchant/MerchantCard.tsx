import { Ionicons } from '@expo/vector-icons';
import type { StoreSummary } from '@pedidos-ya/shared';
import { formatMoney } from '@pedidos-ya/shared';
import { Pressable, Text, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';

interface MerchantCardProps {
  merchant: StoreSummary;
  onPress?: () => void;
}

export function MerchantCard({ merchant, onPress }: MerchantCardProps) {
  return (
    <Pressable
      onPress={onPress}
      className="mb-3 rounded-2xl border border-neutral-200 bg-white p-4 active:opacity-80"
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-semibold text-neutral-900">{merchant.name}</Text>
          {merchant.description ? (
            <Text className="mt-1 text-sm text-neutral-500" numberOfLines={2}>
              {merchant.description}
            </Text>
          ) : null}
        </View>
        <Badge label={merchant.is_open ? 'Abierto' : 'Cerrado'} tone={merchant.is_open ? 'success' : 'neutral'} />
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-xs text-neutral-500">{merchant.address_line}</Text>
          {merchant.category ? (
            <Text className="mt-1 text-xs text-neutral-400">{merchant.category}</Text>
          ) : null}
        </View>
        <View className="flex-row items-center">
          <Ionicons name="bicycle-outline" size={14} color="#ea580c" />
          <Text className="ml-1 text-xs font-medium text-brand-700">
            {formatMoney(merchant.delivery_fee)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
