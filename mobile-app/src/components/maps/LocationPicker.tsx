import {
  LALLAGUA_CENTER,
  LALLAGUA_MAP_DELTA,
  type Coordinates,
} from '@pedidos-ya/shared';
import { useEffect, useRef } from 'react';
import { Platform, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import { isGoogleMapsConfigured } from '@/lib/env';

import { MapFallback } from './MapFallback';

interface LocationPickerProps {
  value: Coordinates;
  onChange: (coords: Coordinates) => void;
  /** Centro al que se mueve el mapa al elegir una zona. */
  center?: Coordinates;
  height?: number;
}

/** Mapa de Llallagua con un pin que el cliente puede arrastrar o tocar. */
export function LocationPicker({
  value,
  onChange,
  center,
  height = 230,
}: LocationPickerProps) {
  const mapRef = useRef<MapView | null>(null);

  useEffect(() => {
    if (!center || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        latitude: center.latitude,
        longitude: center.longitude,
        ...LALLAGUA_MAP_DELTA,
      },
      350,
    );
  }, [center]);

  const initialRegion: Region = {
    latitude: center?.latitude ?? value.latitude ?? LALLAGUA_CENTER.latitude,
    longitude: center?.longitude ?? value.longitude ?? LALLAGUA_CENTER.longitude,
    ...LALLAGUA_MAP_DELTA,
  };

  // En Android sin API key el MapView nativo crashea al montarse.
  if (Platform.OS === 'android' && !isGoogleMapsConfigured) {
    return (
      <MapFallback
        points={[{ ...value, title: 'Punto de entrega' }]}
        height={height}
        hint="Usá el botón de GPS o ajustá la zona; las coordenadas se guardan igual."
      />
    );
  }

  return (
    <View className="overflow-hidden rounded-2xl border border-neutral-200" style={{ height }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={initialRegion}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        onPress={(event) => onChange(event.nativeEvent.coordinate)}
      >
        <Marker
          draggable
          coordinate={value}
          title="Punto de entrega"
          description="Arrastrá el pin para ajustar tu ubicación exacta"
          pinColor="#ea580c"
          onDragEnd={(event) => onChange(event.nativeEvent.coordinate)}
        />
      </MapView>

      <View className="border-t border-neutral-200 bg-white px-3 py-2">
        <Text className="text-xs text-neutral-500">
          Arrastrá el pin o tocá el mapa para fijar tu punto exacto en Llallagua.
        </Text>
      </View>
    </View>
  );
}
