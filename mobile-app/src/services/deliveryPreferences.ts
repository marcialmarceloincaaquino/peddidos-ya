import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'pedidosya.delivery.last';

export interface DeliveryPreference {
  address: string;
  reference: string;
  zoneId: string | null;
}

/**
 * Última dirección/referencia usada por el cliente. Se guarda solo en el
 * dispositivo para autocompletar el siguiente pedido.
 */
export async function loadDeliveryPreference(): Promise<DeliveryPreference | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<DeliveryPreference>;
    if (typeof parsed.address !== 'string' || !parsed.address.trim()) return null;

    return {
      address: parsed.address,
      reference: typeof parsed.reference === 'string' ? parsed.reference : '',
      zoneId: typeof parsed.zoneId === 'string' ? parsed.zoneId : null,
    };
  } catch {
    return null;
  }
}

export async function saveDeliveryPreference(preference: DeliveryPreference): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preference));
  } catch {
    // No es crítico: si falla el guardado, el pedido ya se creó.
  }
}
