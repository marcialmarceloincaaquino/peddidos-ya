import type { Coordinates } from '@pedidos-ya/shared';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

import { getCurrentCoordinates, requestLocationPermission } from '@/services/locations';

interface UseLocationOptions {
  /** Sigue la posición en tiempo real (útil para repartidores). */
  watch?: boolean;
}

interface UseLocationResult {
  coords: Coordinates | null;
  error: string | null;
  loading: boolean;
  permissionGranted: boolean | null;
  refresh: () => Promise<void>;
}

export function useLocation({ watch = false }: UseLocationOptions = {}): UseLocationResult {
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const current = await getCurrentCoordinates();
      setCoords(current);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo obtener la ubicación.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    void (async () => {
      try {
        const granted = await requestLocationPermission();
        if (cancelled) return;
        setPermissionGranted(granted);

        if (!granted) {
          setError('Necesitamos permiso de ubicación para mostrar comercios cercanos.');
          setLoading(false);
          return;
        }

        const current = await getCurrentCoordinates();
        if (!cancelled) {
          setCoords(current);
          setError(null);
        }

        if (watch) {
          subscription = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.High,
              timeInterval: 10_000,
              distanceInterval: 20,
            },
            (position) => {
              if (cancelled) return;
              setCoords({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              });
            },
          );
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : 'No se pudo acceder a la ubicación.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [watch]);

  return { coords, error, loading, permissionGranted, refresh };
}
