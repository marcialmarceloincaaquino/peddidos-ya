import type { OrderStatusTone } from '@pedidos-ya/shared';
import { Text } from 'react-native';

const TONE_CLASSES: Record<OrderStatusTone, string> = {
  neutral: 'bg-neutral-100 text-neutral-700',
  info: 'bg-sky-100 text-sky-700',
  warning: 'bg-amber-100 text-amber-800',
  success: 'bg-emerald-100 text-emerald-700',
  danger: 'bg-red-100 text-red-700',
};

interface BadgeProps {
  label: string;
  tone?: OrderStatusTone;
  className?: string;
}

export function Badge({ label, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <Text
      className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold ${TONE_CLASSES[tone]} ${className}`}
    >
      {label}
    </Text>
  );
}
