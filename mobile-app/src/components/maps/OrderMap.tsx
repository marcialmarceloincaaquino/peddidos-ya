import { Platform, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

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

export function OrderMap({ points, height = 220 }: OrderMapProps) {
  const first = points[0];

  if (!first) {
    return (
      <View className="items-center justify-center rounded-2xl bg-neutral-100" style={{ height }}>
        <Text className="text-sm text-neutral-500">Sin ubicación para mostrar</Text>
      </View>
    );
  }

  const region: Region = {
    latitude: first.latitude,
    longitude: first.longitude,
    latitudeDelta: 0.02,
    longitudeDelta: 0.02,
  };

  return (
    <View className="overflow-hidden rounded-2xl" style={{ height }}>
      <MapView
        style={{ flex: 1 }}
        initialRegion={region}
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
    </View>
  );
}
