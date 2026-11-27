import {
  PAYMENT_METHOD_LABELS,
  formatDistance,
  formatMoney,
  type AvailableOrder,
} from '@pedidos-ya/shared';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';

interface AvailableOrderCardProps {
  order: AvailableOrder;
  accepting?: boolean;
  onAccept: (order: AvailableOrder) => void;
}

export function AvailableOrderCard({ order, accepting, onAccept }: AvailableOrderCardProps) {
  return (
    <View className="mb-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-semibold text-neutral-900">{order.merchant_name}</Text>
          <Text className="mt-1 text-xs text-neutral-500">#{order.code}</Text>
        </View>
        <Text className="text-sm font-medium text-brand-700">
          {formatDistance(order.distance_meters)}
        </Text>
      </View>

      <View className="mt-3 gap-1">
        <Text className="text-sm text-neutral-600">Recoger en: {order.merchant_address_line}</Text>
        <Text className="text-sm text-neutral-600">Entregar en: {order.delivery_address_line}</Text>
        <Text className="text-sm text-neutral-600">
          {PAYMENT_METHOD_LABELS[order.payment_method]} · {formatMoney(order.total)}
        </Text>
        <Text className="text-sm font-medium text-emerald-700">
          Ganas {formatMoney(order.delivery_fee)} por el envío
        </Text>
      </View>

      <Button
        title="Aceptar pedido"
        onPress={() => onAccept(order)}
        loading={accepting}
        className="mt-4"
      />
    </View>
  );
}
