import type { Coordinates } from '@pedidos-ya/shared';
import * as Location from 'expo-location';

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentCoordinates(): Promise<Coordinates> {
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

export async function reverseGeocode(coords: Coordinates): Promise<string | null> {
  const results = await Location.reverseGeocodeAsync(coords);
  const first = results[0];
  if (!first) return null;

  const parts = [first.street, first.streetNumber, first.district, first.city].filter(
    (part): part is string => Boolean(part),
  );

  return parts.length > 0 ? parts.join(', ') : null;
}
