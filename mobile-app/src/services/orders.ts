import {
  roundMoney,
  type ApiCreateOrderRequest,
  type ApiOrder,
  type ApiOrderItem,
  type Coordinates,
  type CreateOrderInput,
  type CreateOrderItemInput,
  type MerchantSummary,
  type OrderItemRow,
  type OrderQuote,
  type OrderRow,
  type OrderStatusHistoryRow,
  type OrderWithRelations,
  type ProfileRow,
  type StoreProduct,
  type StoreSummary,
} from '@pedidos-ya/shared';

import { ApiError, api, buildQuery } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

/* -------------------------------------------------------------------------- */
/* Mapeo ApiOrder (backend Express) -> OrderWithRelations (UI móvil)           */
/* -------------------------------------------------------------------------- */

function mapStoreToMerchant(store: StoreSummary): MerchantSummary {
  return {
    id: store.id,
    name: store.name,
    description: store.description,
    logo_url: null,
    address_line: store.address_line,
    latitude: store.latitude,
    longitude: store.longitude,
    delivery_radius_meters: 0,
    rating: 0,
    is_active: store.is_open,
    qr_image_url: store.qr_image_url,
  };
}

function mapOrderItem(item: ApiOrderItem, orderId: string): OrderItemRow {
  return {
    id: item.id,
    order_id: orderId,
    product_id: item.product_id,
    product_name: item.product_name,
    unit_price: Number(item.unit_price),
    quantity: Number(item.quantity),
    line_total: Number(item.line_total),
    notes: item.notes,
    created_at: '',
  };
}

function mapApiOrder(order: ApiOrder, merchant: MerchantSummary | null = null): OrderWithRelations {
  const isCash = order.payment_method === 'efectivo';
  const hasProof = Boolean(order.qr_receipt_url);

  const base: OrderRow = {
    id: order.id,
    code: order.id.slice(0, 8).toUpperCase(),
    customer_id: order.customer_id,
    merchant_id: order.store_id,
    driver_id: order.driver_id,
    status: order.status,
    payment_method: order.payment_method,
    payment_status: hasProof ? 'confirmado' : 'pendiente',
    payment_proof_url: order.qr_receipt_url,
    subtotal: Number(order.subtotal),
    delivery_fee: Number(order.delivery_fee),
    total: Number(order.total),
    cash_received: isCash ? order.cash_tendered : null,
    change_amount:
      isCash && order.cash_tendered != null
        ? roundMoney(Math.max(0, Number(order.cash_tendered) - Number(order.total)))
        : null,
    delivery_address_line: order.delivery_address,
    delivery_reference: order.delivery_reference,
    delivery_zone: order.delivery_zone,
    delivery_latitude: order.delivery_latitude,
    delivery_longitude: order.delivery_longitude,
    notes: null,
    cancellation_reason: order.cancellation_reason,
    accepted_at: null,
    ready_at: null,
    picked_up_at: null,
    delivered_at: null,
    cancelled_at: null,
    created_at: order.created_at,
    updated_at: order.created_at,
  };

  return {
    ...base,
    merchant,
    customer: order.customer_name
      ? { id: order.customer_id, full_name: order.customer_name, phone: null, avatar_url: null }
      : null,
    driver:
      order.driver_id && order.driver_name
        ? { id: order.driver_id, full_name: order.driver_name, phone: null, avatar_url: null }
        : null,
    order_items: order.items.map((item) => mapOrderItem(item, order.id)),
    order_status_history: [] as OrderStatusHistoryRow[],
  };
}

async function fetchApiOrder(orderId: string): Promise<ApiOrder | null> {
  try {
    return await api.get<ApiOrder>(`/api/orders/${orderId}`);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return null;
    throw cause;
  }
}

/* -------------------------------------------------------------------------- */
/* Cotización / creación                                                       */
/* -------------------------------------------------------------------------- */

export async function quoteOrder(
  merchantId: string,
  items: readonly CreateOrderItemInput[],
  _coords: Coordinates,
): Promise<OrderQuote> {
  const [store, products] = await Promise.all([
    api.get<StoreSummary>(`/api/stores/${merchantId}`),
    api.get<StoreProduct[]>(`/api/stores/${merchantId}/products`),
  ]);

  const prices = new Map(products.map((product) => [product.id, Number(product.price)]));

  const subtotal = roundMoney(
    items.reduce((sum, item) => {
      const price = prices.get(item.product_id);
      if (price == null) {
        throw new Error('Uno de los productos ya no está disponible en este comercio.');
      }
      return sum + price * item.quantity;
    }, 0),
  );

  const deliveryFee = roundMoney(Number(store.delivery_fee));

  return {
    subtotal,
    delivery_fee: deliveryFee,
    total: roundMoney(subtotal + deliveryFee),
    min_order_total: 0,
  };
}

export async function createOrder(input: CreateOrderInput): Promise<string> {
  const customerId = useAuthStore.getState().profile?.id;
  if (!customerId) {
    throw new Error('Necesitás iniciar sesión para crear un pedido.');
  }

  const payload: ApiCreateOrderRequest = {
    customer_id: customerId,
    store_id: input.merchantId,
    items: input.items.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      notes: item.notes ?? null,
    })),
    payment_method: input.paymentMethod,
    cash_tendered: input.cashReceived ?? null,
    delivery_address: input.addressLine,
    delivery_zone: input.deliveryZone ?? null,
    delivery_reference: input.addressReference ?? null,
    latitude: input.latitude,
    longitude: input.longitude,
  };

  const order = await api.post<ApiOrder>('/api/orders', payload);
  return order.id;
}

/* -------------------------------------------------------------------------- */
/* Consultas                                                                   */
/* -------------------------------------------------------------------------- */

export async function fetchCustomerOrders(customerId: string): Promise<OrderWithRelations[]> {
  const orders = await api.get<ApiOrder[]>(
    `/api/orders${buildQuery({ customer_id: customerId })}`,
  );

  return orders.map((order) => mapApiOrder(order));
}

export async function fetchOrderById(orderId: string): Promise<OrderWithRelations | null> {
  const order = await fetchApiOrder(orderId);
  if (!order) return null;

  let merchant: MerchantSummary | null = null;
  try {
    const store = await api.get<StoreSummary>(`/api/stores/${order.store_id}`);
    merchant = mapStoreToMerchant(store);
  } catch {
    // Si el comercio no se puede cargar, igual mostramos el pedido.
  }

  return mapApiOrder(order, merchant);
}

/* -------------------------------------------------------------------------- */
/* Acciones                                                                    */
/* -------------------------------------------------------------------------- */

export async function cancelOrder(orderId: string, reason: string): Promise<void> {
  await api.patch<ApiOrder>(`/api/orders/${orderId}/status`, {
    status: 'cancelado',
    reason,
  });
}

export async function attachPaymentProof(orderId: string, proofPath: string): Promise<void> {
  await api.patch<ApiOrder>(`/api/orders/${orderId}/payment-proof`, {
    qr_receipt_url: proofPath,
  });
}

export async function fetchDriverProfileForOrder(
  driverId: string,
): Promise<Pick<ProfileRow, 'id' | 'full_name' | 'phone' | 'avatar_url'> | null> {
  try {
    const user = await api.get<{ id: string; full_name: string; phone: string | null }>(
      `/api/users/${driverId}`,
    );
    return {
      id: user.id,
      full_name: user.full_name,
      phone: user.phone,
      avatar_url: null,
    };
  } catch {
    return null;
  }
}

export async function fetchLatestDriverLocation(
  driverId: string,
): Promise<{ latitude: number; longitude: number; recorded_at: string } | null> {
  try {
    return await api.get<{ latitude: number; longitude: number; recorded_at: string }>(
      `/api/drivers/${driverId}/location`,
    );
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Suscripciones (polling REST; Express no expone Realtime)                    */
/* -------------------------------------------------------------------------- */

export interface OrderSubscription {
  unsubscribe: () => void;
}

const ORDER_POLL_MS = 5_000;
const DRIVER_POLL_MS = 10_000;

/** Polling de un pedido para reemplazar el Realtime de Supabase. */
export function subscribeToOrder(
  orderId: string,
  onChange: (order: OrderRow) => void,
): OrderSubscription {
  let active = true;

  const tick = async () => {
    if (!active) return;
    try {
      const order = await fetchApiOrder(orderId);
      if (active && order) onChange(mapApiOrder(order));
    } catch {
      // El hook principal ya muestra el error de carga; ignoramos fallos de polling.
    }
  };

  const timer = setInterval(() => {
    void tick();
  }, ORDER_POLL_MS);

  return {
    unsubscribe: () => {
      active = false;
      clearInterval(timer);
    },
  };
}

/** Polling de la ubicación del repartidor para reemplazar el Realtime de Supabase. */
export function subscribeToDriverLocation(driverId: string, onChange: () => void): OrderSubscription {
  let active = true;

  const timer = setInterval(() => {
    if (active) onChange();
  }, DRIVER_POLL_MS);

  return {
    unsubscribe: () => {
      active = false;
      clearInterval(timer);
    },
  };
}
