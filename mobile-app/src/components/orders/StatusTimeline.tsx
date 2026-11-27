import {
  ORDER_STATUS_DESCRIPTIONS,
  buildOrderTimeline,
  type OrderStatus,
} from '@pedidos-ya/shared';
import { Text, View } from 'react-native';

interface StatusTimelineProps {
  status: OrderStatus;
}

export function StatusTimeline({ status }: StatusTimelineProps) {
  if (status === 'cancelado') {
    return (
      <View className="rounded-2xl border border-red-200 bg-red-50 p-4">
        <Text className="text-base font-semibold text-red-700">Pedido cancelado</Text>
        <Text className="mt-1 text-sm text-red-600">{ORDER_STATUS_DESCRIPTIONS.cancelado}</Text>
      </View>
    );
  }

  const steps = buildOrderTimeline(status);

  return (
    <View>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <View key={step.status} className="flex-row">
            <View className="items-center">
              <View
                className={`h-4 w-4 rounded-full border-2 ${
                  step.current
                    ? 'border-brand-600 bg-brand-500'
                    : step.reached
                      ? 'border-brand-500 bg-brand-200'
                      : 'border-neutral-300 bg-white'
                }`}
              />
              {!isLast ? (
                <View
                  className={`mb-1 h-8 w-0.5 ${step.reached ? 'bg-brand-300' : 'bg-neutral-200'}`}
                />
              ) : null}
            </View>
            <View className="mb-4 ml-3 flex-1">
              <Text
                className={`text-sm ${
                  step.current
                    ? 'font-semibold text-brand-700'
                    : step.reached
                      ? 'font-medium text-neutral-800'
                      : 'text-neutral-400'
                }`}
              >
                {step.label}
              </Text>
              {step.current ? (
                <Text className="mt-0.5 text-xs text-neutral-500">
                  {ORDER_STATUS_DESCRIPTIONS[step.status]}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
