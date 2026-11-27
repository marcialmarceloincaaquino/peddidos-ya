import type {
  Coordinates,
  CreateOrderInput,
  CreateOrderItemInput,
  Json,
  OrderItemRow,
  OrderQuote,
  OrderRow,
  OrderStatusHistoryRow,
  OrderWithRelations,
  ProfileRow,
} from '@pedidos-ya/shared';
import { supabase } from '@/lib/supabase';

export async function quoteOrder(
  merchantId: string,
  items: readonly CreateOrderItemInput[],
  coords: Coordinates,
): Promise<OrderQuote> {
  const payload: Json = items.map((item) => ({
    product_id: item.product_id,
    quantity: item.quantity,
  }));

  const { data, error } = await supabase.rpc('quote_order', {
    p_merchant_id: merchantId,
    p_items: payload,
    p_lat: coords.latitude,
    p_lng: coords.longitude,
  });

  if (error) throw new Error(error.message);
  return data;
}

export async function createOrder(input: CreateOrderInput): Promise<string> {
  const items: Json = input.items.map((item) => ({
    product_id: item.product_id,
    quantity: item.quantity,
    notes: item.notes ?? null,
  }));

  const { data, error } = await supabase.rpc('create_order', {
    p_merchant_id: input.merchantId,
    p_items: items,
    p_payment_method: input.paymentMethod,
    p_cash_received: input.cashReceived ?? null,
    p_address_line: input.addressLine,
    p_address_reference: input.addressReference ?? null,
    p_lat: input.latitude,
    p_lng: input.longitude,
    p_notes: input.notes ?? null,
  });

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchCustomerOrders(customerId: string): Promise<OrderWithRelations[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, merchant:merchants(*), order_items(*)')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
    .returns<OrderWithRelations[]>();

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchOrderById(orderId: string): Promise<OrderWithRelations | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, merchant:merchants(*), order_items(*)')
    .eq('id', orderId)
    .maybeSingle()
    .returns<OrderWithRelations | null>();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const order = data;

  if (order.driver_id) {
    const { data: driver } = await supabase
      .from('profiles')
      .select('id, full_name, phone, avatar_url')
      .eq('id', order.driver_id)
      .maybeSingle();
    order.driver = driver;
  }

  const { data: history } = await supabase
    .from('order_status_history')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  order.order_status_history = (history ?? []) as OrderStatusHistoryRow[];
  order.order_items = (order.order_items ?? []) as OrderItemRow[];

  return order;
}

export async function cancelOrder(orderId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_order', {
    p_order_id: orderId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
}

export async function attachPaymentProof(orderId: string, proofPath: string): Promise<void> {
  const { error } = await supabase.rpc('attach_payment_proof', {
    p_order_id: orderId,
    p_proof_url: proofPath,
  });
  if (error) throw new Error(error.message);
}

export async function fetchDriverProfileForOrder(
  driverId: string,
): Promise<Pick<ProfileRow, 'id' | 'full_name' | 'phone' | 'avatar_url'> | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, phone, avatar_url')
    .eq('id', driverId)
    .maybeSingle();
  return data;
}

export async function fetchLatestDriverLocation(
  driverId: string,
): Promise<{ latitude: number; longitude: number; recorded_at: string } | null> {
  const { data, error } = await supabase
    .from('driver_locations')
    .select('latitude, longitude, recorded_at')
    .eq('driver_id', driverId)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return data;
}

export interface OrderSubscription {
  unsubscribe: () => void;
}

/** Suscripción Realtime a los cambios de un pedido. */
export function subscribeToOrder(
  orderId: string,
  onChange: (order: OrderRow) => void,
): OrderSubscription {
  const channel = supabase
    .channel(`order:${orderId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
      (payload) => onChange(payload.new as OrderRow),
    )
    .subscribe();

  return {
    unsubscribe: () => {
      void supabase.removeChannel(channel);
    },
  };
}

/** Suscripción Realtime a la ubicación del repartidor asignado. */
export function subscribeToDriverLocation(driverId: string, onChange: () => void): OrderSubscription {
  const channel = supabase
    .channel(`driver-location:${driverId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'driver_locations',
        filter: `driver_id=eq.${driverId}`,
      },
      () => onChange(),
    )
    .subscribe();

  return {
    unsubscribe: () => {
      void supabase.removeChannel(channel);
    },
  };
}
