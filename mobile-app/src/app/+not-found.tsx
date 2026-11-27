import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function NotFoundScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-neutral-50 px-6">
      <Text className="text-lg font-semibold text-neutral-900">Pantalla no encontrada</Text>
      <Link href="/" className="mt-4 text-brand-600">
        Volver al inicio
      </Link>
    </View>
  );
}
