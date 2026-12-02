import { LALLAGUA_CENTER, LALLAGUA_MAP_DELTA } from '@pedidos-ya/shared';
import { Platform, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import { isGoogleMapsConfigured } from '@/lib/env';

import { MapFallback } from './MapFallback';

export interface MapPoint {
  latitude: number;
  longitude: number;
  title?: string;
  description?: string;
  color?: string;
}

interface OrderMapProps {
  points: MapPoint[];
  height?: number;
}

function buildRegion(points: readonly MapPoint[]): Region {
  if (points.length === 0) {
    return {
      latitude: LALLAGUA_CENTER.latitude,
      longitude: LALLAGUA_CENTER.longitude,
      ...LALLAGUA_MAP_DELTA,
    };
  }

  const latitudes = points.map((point) => point.latitude);
  const longitudes = points.map((point) => point.longitude);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.8, LALLAGUA_MAP_DELTA.latitudeDelta / 3),
    longitudeDelta: Math.max((maxLng - minLng) * 1.8, LALLAGUA_MAP_DELTA.longitudeDelta / 3),
  };
}

export function OrderMap({ points, height = 220 }: OrderMapProps) {
  // En Android sin API key el MapView nativo crashea al montarse.
  if (Platform.OS === 'android' && !isGoogleMapsConfigured) {
    return <MapFallback points={points} height={height} />;
  }

  return (
    <View className="overflow-hidden rounded-2xl" style={{ height }}>
      <MapView
        style={{ flex: 1 }}
        initialRegion={buildRegion(points)}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      >
        {points.map((point, index) => (
          <Marker
            key={`${point.latitude}-${point.longitude}-${index}`}
            coordinate={{ latitude: point.latitude, longitude: point.longitude }}
            title={point.title}
            description={point.description}
            pinColor={point.color}
          />
        ))}
      </MapView>
      {points.length === 0 ? (
        <View className="absolute inset-0 items-center justify-center">
          <Text className="text-sm text-neutral-500">Sin ubicación para mostrar</Text>
        </View>
      ) : null}
    </View>
  );
}
