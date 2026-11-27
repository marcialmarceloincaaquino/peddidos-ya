import { formatMoney, type PaymentMethod } from '@pedidos-ya/shared';
import { Text, View } from 'react-native';

interface PaymentSummaryProps {
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod?: PaymentMethod;
  cashReceived?: number | null;
  changeAmount?: number | null;
}

export function PaymentSummary({
  subtotal,
  deliveryFee,
  total,
  paymentMethod,
  cashReceived,
  changeAmount,
}: PaymentSummaryProps) {
  return (
    <View className="gap-1.5">
      <View className="flex-row justify-between">
        <Text className="text-sm text-neutral-500">Subtotal</Text>
        <Text className="text-sm text-neutral-800">{formatMoney(subtotal)}</Text>
      </View>
      <View className="flex-row justify-between">
        <Text className="text-sm text-neutral-500">Envío</Text>
        <Text className="text-sm text-neutral-800">{formatMoney(deliveryFee)}</Text>
      </View>
      <View className="mt-1 flex-row justify-between border-t border-neutral-200 pt-2">
        <Text className="text-base font-semibold text-neutral-900">Total</Text>
        <Text className="text-base font-semibold text-neutral-900">{formatMoney(total)}</Text>
      </View>

      {paymentMethod === 'efectivo' && cashReceived != null ? (
        <>
          <View className="mt-2 flex-row justify-between">
            <Text className="text-sm text-neutral-500">Paga con</Text>
            <Text className="text-sm text-neutral-800">{formatMoney(cashReceived)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-sm text-neutral-500">Cambio</Text>
            <Text className="text-sm font-semibold text-emerald-700">
              {formatMoney(changeAmount ?? Math.max(0, cashReceived - total))}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}
