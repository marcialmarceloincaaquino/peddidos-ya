import { formatDistance, type NearbyMerchant } from '@pedidos-ya/shared';
import { Pressable, Text, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';

interface MerchantCardProps {
  merchant: NearbyMerchant;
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
        <Badge label={`★ ${merchant.rating.toFixed(1)}`} tone="success" />
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-xs text-neutral-500">{merchant.address_line}</Text>
        <Text className="text-xs font-medium text-brand-700">
          {formatDistance(merchant.distance_meters)}
        </Text>
      </View>
    </Pressable>
  );
}
