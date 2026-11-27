import { PAYMENT_PROOFS_BUCKET } from '@pedidos-ya/shared';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

export async function pickPaymentProof(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Necesitamos permiso para acceder a tus fotos.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    allowsEditing: false,
  });

  if (result.canceled) return null;
  return result.assets[0]?.uri ?? null;
}

/**
 * Sube el comprobante al bucket privado y devuelve el path interno.
 * Se guarda el path (no una URL pública) porque el bucket es privado.
 */
export async function uploadPaymentProof(
  userId: string,
  orderId: string,
  localUri: string,
): Promise<string> {
  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();
  const extension = localUri.split('.').pop()?.toLowerCase() ?? 'jpg';
  const contentType = extension === 'png' ? 'image/png' : 'image/jpeg';
  const path = `${userId}/${orderId}-${Date.now()}.${extension}`;

  const { error } = await supabase.storage
    .from(PAYMENT_PROOFS_BUCKET)
    .upload(path, arrayBuffer, { contentType, upsert: true });

  if (error) throw new Error(error.message);
  return path;
}

export async function createProofSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(PAYMENT_PROOFS_BUCKET)
    .createSignedUrl(path, 60 * 60);

  if (error) return null;
  return data.signedUrl;
}
