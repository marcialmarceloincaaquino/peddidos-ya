import type {
  AvailableOrder,
  Coordinates,
  DriverProfileRow,
  OrderWithRelations,
} from '@pedidos-ya/shared';
import { supabase } from '@/lib/supabase';

export async function fetchAvailableOrders(
  coords: Coordinates,
  radiusMeters = 5000,
): Promise<AvailableOrder[]> {
  const { data, error } = await supabase.rpc('available_orders_for_driver', {
    p_lat: coords.latitude,
    p_lng: coords.longitude,
    p_radius_meters: radiusMeters,
  });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchDriverProfile(userId: string): Promise<DriverProfileRow | null> {
  const { data, error } = await supabase
    .from('driver_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchActiveDriverOrder(
  driverId: string,
): Promise<OrderWithRelations | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, merchant:merchants(*), order_items(*)')
    .eq('driver_id', driverId)
    .eq('status', 'en_camino')
    .maybeSingle()
    .returns<OrderWithRelations | null>();

  if (error) throw new Error(error.message);
  return data;
}

export async function acceptOrder(orderId: string): Promise<void> {
  const { error } = await supabase.rpc('driver_accept_order', { p_order_id: orderId });
  if (error) throw new Error(error.message);
}

export async function markOrderDelivered(orderId: string): Promise<void> {
  const { error } = await supabase.rpc('driver_mark_delivered', { p_order_id: orderId });
  if (error) throw new Error(error.message);
}

export async function setDriverAvailability(available: boolean): Promise<void> {
  const { error } = await supabase.rpc('set_driver_availability', { p_available: available });
  if (error) throw new Error(error.message);
}

export async function updateDriverLocation(coords: Coordinates): Promise<void> {
  const { error } = await supabase.rpc('driver_update_location', {
    p_lat: coords.latitude,
    p_lng: coords.longitude,
  });
  if (error) throw new Error(error.message);
}
