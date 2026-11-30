import { LALLAGUA_CENTER } from '@pedidos-ya/shared';
import { Text, View } from 'react-native';

import type { MapPoint } from './OrderMap';

interface OrderMapProps {
  points: MapPoint[];
  height?: number;
}

/** Fallback para web: react-native-maps no soporta el navegador. */
export function OrderMap({ points, height = 220 }: OrderMapProps) {
  return (
    <View
      className="items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-100 px-4"
      style={{ height }}
    >
      <Text className="text-sm font-medium text-neutral-700">Mapa no disponible en web</Text>
      {points.length > 0 ? (
        <Text className="mt-2 text-center text-xs text-neutral-500">
          {points
            .map(
              (point) =>
                `${point.title ?? 'Punto'}: ${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`,
            )
            .join('  ·  ')}
        </Text>
      ) : (
        <Text className="mt-2 text-center text-xs text-neutral-500">
          Centro de Llallagua: {LALLAGUA_CENTER.latitude.toFixed(4)},{' '}
          {LALLAGUA_CENTER.longitude.toFixed(4)}
        </Text>
      )}
    </View>
  );
}
