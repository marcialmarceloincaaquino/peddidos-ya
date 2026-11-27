import type {
  Coordinates,
  MerchantRow,
  NearbyMerchant,
  ProductCategoryRow,
  ProductRow,
} from '@pedidos-ya/shared';
import { supabase } from '@/lib/supabase';

export async function fetchNearbyMerchants(
  coords: Coordinates,
  radiusMeters = 5000,
): Promise<NearbyMerchant[]> {
  const { data, error } = await supabase.rpc('nearby_merchants', {
    p_lat: coords.latitude,
    p_lng: coords.longitude,
    p_radius_meters: radiusMeters,
  });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchMerchantById(merchantId: string): Promise<MerchantRow | null> {
  const { data, error } = await supabase
    .from('merchants')
    .select('*')
    .eq('id', merchantId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchMerchantProducts(merchantId: string): Promise<ProductRow[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('merchant_id', merchantId)
    .eq('is_available', true)
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchMerchantCategories(
  merchantId: string,
): Promise<ProductCategoryRow[]> {
  const { data, error } = await supabase
    .from('product_categories')
    .select('*')
    .eq('merchant_id', merchantId)
    .order('sort_order', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}
