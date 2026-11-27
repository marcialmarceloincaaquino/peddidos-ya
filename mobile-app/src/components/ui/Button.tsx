import type { PressableProps } from 'react-native';
import { ActivityIndicator, Pressable, Text } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  className?: string;
}

const CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-brand-500',
  secondary: 'bg-white border border-brand-200',
  ghost: 'bg-transparent',
  danger: 'bg-red-600',
};

const TEXT: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-brand-700',
  ghost: 'text-brand-600',
  danger: 'text-white',
};

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled) || loading;

  return (
    <Pressable
      accessibilityRole="button"
      className={`flex-row items-center justify-center rounded-xl px-4 py-3 ${
        CONTAINER[variant]
      } ${isDisabled ? 'opacity-60' : 'active:opacity-80'} ${className}`}
      disabled={isDisabled}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' || variant === 'ghost' ? '#ea580c' : '#fff'} />
      ) : (
        <Text className={`text-center text-base font-semibold ${TEXT[variant]}`}>{title}</Text>
      )}
    </Pressable>
  );
}
