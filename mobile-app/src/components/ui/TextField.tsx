import type { TextInputProps } from 'react-native';
import { Text, TextInput, View } from 'react-native';

interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string | null;
  containerClassName?: string;
}

export function TextField({
  label,
  error,
  hint,
  containerClassName = '',
  className = '',
  ...rest
}: TextFieldProps) {
  return (
    <View className={`mb-4 ${containerClassName}`}>
      {label ? <Text className="mb-1.5 text-sm font-medium text-neutral-700">{label}</Text> : null}
      <TextInput
        className={`rounded-xl border bg-white px-3.5 py-3 text-base text-neutral-900 ${
          error ? 'border-red-400' : 'border-neutral-300'
        } ${className}`}
        placeholderTextColor="#9ca3af"
        {...rest}
      />
      {error ? <Text className="mt-1 text-xs text-red-600">{error}</Text> : null}
      {!error && hint ? <Text className="mt-1 text-xs text-neutral-500">{hint}</Text> : null}
    </View>
  );
}
