import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  formatMoney,
  type OrderWithRelations,
} from '@pedidos-ya/shared';
import { Pressable, Text, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';

interface OrderCardProps {
  order: OrderWithRelations;
  onPress?: () => void;
}

export function OrderCard({ order, onPress }: OrderCardProps) {
  const created = new Date(order.created_at);

  return (
    <Pressable
      onPress={onPress}
      className="mb-3 rounded-2xl border border-neutral-200 bg-white p-4 active:opacity-80"
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-semibold text-neutral-900">
            {order.merchant?.name ?? 'Pedido'}
          </Text>
          <Text className="mt-1 text-xs text-neutral-500">#{order.code}</Text>
        </View>
        <Badge label={ORDER_STATUS_LABELS[order.status]} tone={ORDER_STATUS_TONE[order.status]} />
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-sm text-neutral-500">
          {created.toLocaleString('es-PY', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
        <Text className="text-base font-semibold text-neutral-900">{formatMoney(order.total)}</Text>
      </View>
    </Pressable>
  );
}
