import { LALLAGUA_CENTER } from '@pedidos-ya/shared';
import { Linking, Pressable, Text, View } from 'react-native';

export interface FallbackMapPoint {
  latitude: number;
  longitude: number;
  title?: string;
}

interface MapFallbackProps {
  points?: readonly FallbackMapPoint[];
  height?: number;
  hint?: string;
}

function buildMapsUrl(point: FallbackMapPoint): string {
  return `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`;
}

/**
 * Se muestra cuando `react-native-maps` no puede inicializarse en Android
 * porque la build no tiene `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`. Montar el
 * `MapView` nativo sin clave hace crashear la app, así que preferimos un
 * panel informativo con las coordenadas y un enlace al mapa externo.
 */
export function MapFallback({ points = [], height = 220, hint }: MapFallbackProps) {
  const first = points[0];
  const target = first ?? LALLAGUA_CENTER;

  return (
    <View
      className="items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-100 px-4"
      style={{ height }}
    >
      <Text className="text-sm font-medium text-neutral-700">Mapa no disponible en esta app</Text>
      <Text className="mt-2 text-center text-xs text-neutral-500">
        {points.length > 0
          ? points
              .map(
                (point) =>
                  `${point.title ?? 'Punto'}: ${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`,
              )
              .join('  ·  ')
          : `Centro de Llallagua: ${LALLAGUA_CENTER.latitude.toFixed(4)}, ${LALLAGUA_CENTER.longitude.toFixed(4)}`}
      </Text>
      {hint ? (
        <Text className="mt-2 text-center text-xs text-neutral-500">{hint}</Text>
      ) : null}
      <Pressable
        className="mt-3 rounded-full bg-brand-600 px-4 py-2"
        onPress={() => {
          void Linking.openURL(buildMapsUrl(target));
        }}
      >
        <Text className="text-xs font-semibold text-white">Abrir en Google Maps</Text>
      </Pressable>
    </View>
  );
}
