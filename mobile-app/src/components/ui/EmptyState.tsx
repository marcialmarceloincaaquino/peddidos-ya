import { Text, View } from 'react-native';

import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  description?: string;
  actionTitle?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionTitle, onAction }: EmptyStateProps) {
  return (
    <View className="items-center justify-center px-6 py-12">
      <Text className="text-center text-lg font-semibold text-neutral-800">{title}</Text>
      {description ? (
        <Text className="mt-2 text-center text-sm text-neutral-500">{description}</Text>
      ) : null}
      {actionTitle && onAction ? (
        <Button title={actionTitle} onPress={onAction} className="mt-6 px-6" />
      ) : null}
    </View>
  );
}
