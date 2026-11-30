import {
  LALLAGUA_CENTER,
  LALLAGUA_MAP_DELTA,
  type Coordinates,
} from '@pedidos-ya/shared';
import { Text, TextInput, View } from 'react-native';

interface LocationPickerProps {
  value: Coordinates;
  onChange: (coords: Coordinates) => void;
  center?: Coordinates;
  height?: number;
}

/** Fallback web: react-native-maps no soporta el navegador. */
export function LocationPicker({ value, onChange, center, height = 230 }: LocationPickerProps) {
  const update = (key: keyof Coordinates, raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    if (!Number.isFinite(parsed)) return;
    onChange({ ...value, [key]: parsed });
  };

  return (
    <View
      className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-100 p-4"
      style={{ minHeight: height }}
    >
      <Text className="text-sm font-medium text-neutral-700">
        Mapa no disponible en web
      </Text>
      <Text className="mt-1 text-xs text-neutral-500">
        Centro de Llallagua: {LALLAGUA_CENTER.latitude.toFixed(4)},{' '}
        {LALLAGUA_CENTER.longitude.toFixed(4)} · radio{' '}
        {LALLAGUA_MAP_DELTA.latitudeDelta.toFixed(3)}
      </Text>
      {center ? (
        <Text className="mt-1 text-xs text-neutral-500">
          Zona elegida: {center.latitude.toFixed(5)}, {center.longitude.toFixed(5)}
        </Text>
      ) : null}

      <View className="mt-3 flex-row gap-3">
        <View className="flex-1">
          <Text className="mb-1 text-xs font-medium text-neutral-600">Latitud</Text>
          <TextInput
            value={String(value.latitude)}
            onChangeText={(text) => update('latitude', text)}
            keyboardType="decimal-pad"
            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm"
          />
        </View>
        <View className="flex-1">
          <Text className="mb-1 text-xs font-medium text-neutral-600">Longitud</Text>
          <TextInput
            value={String(value.longitude)}
            onChangeText={(text) => update('longitude', text)}
            keyboardType="decimal-pad"
            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm"
          />
        </View>
      </View>
    </View>
  );
}
