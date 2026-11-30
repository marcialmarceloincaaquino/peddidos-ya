import type { OrderStatus } from '../domain/order-status';
import type { PaymentMethod } from '../domain/payment';
import type { UserRole } from '../domain/user-role';
import type { Json } from './json';
import type { OrderRow, ProductRow, VehicleType } from './models';

/* -------------------------------------------------------------------------- */
/* Autenticación                                                               */
/* -------------------------------------------------------------------------- */

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: Extract<UserRole, 'cliente' | 'repartidor'>;
}

export interface SignInInput {
  email: string;
  password: string;
}

/* -------------------------------------------------------------------------- */
/* Pedidos (payload que consume la RPC create_order)                           */
/* -------------------------------------------------------------------------- */

export interface CreateOrderItemInput {
  product_id: string;
  quantity: number;
  notes?: string | null;
}

export interface CreateOrderInput {
  merchantId: string;
  items: CreateOrderItemInput[];
  paymentMethod: PaymentMethod;
  /** Obligatorio si paymentMethod === 'efectivo'. */
  cashReceived?: number | null;
  addressLine: string;
  addressReference?: string | null;
  /** Zona/barrio de Llallagua (id de LALLAGUA_ZONES). */
  deliveryZone?: string | null;
  latitude: number;
  longitude: number;
  notes?: string | null;
}

export type CreateOrderRpcArgs = {
  p_merchant_id: string;
  p_items: Json;
  p_payment_method: PaymentMethod;
  p_cash_received: number | null;
  p_address_line: string;
  p_address_reference: string | null;
  p_lat: number;
  p_lng: number;
  p_notes: string | null;
};

export interface OrderQuote {
  subtotal: number;
  delivery_fee: number;
  total: number;
  min_order_total: number;
}

export type QuoteOrderRpcArgs = {
  p_merchant_id: string;
  p_items: Json;
  p_lat: number;
  p_lng: number;
};

/* -------------------------------------------------------------------------- */
/* Resultados geoespaciales de RPC                                             */
/* -------------------------------------------------------------------------- */

export interface NearbyMerchant {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  address_line: string;
  latitude: number;
  longitude: number;
  delivery_radius_meters: number;
  rating: number;
  is_active: boolean;
  distance_meters: number;
}

export interface NearbyDriver {
  id: string;
  full_name: string;
  vehicle_type: VehicleType;
  latitude: number | null;
  longitude: number | null;
  distance_meters: number;
  rating: number;
  is_available: boolean;
}

export interface AvailableOrder {
  id: string;
  code: string;
  merchant_id: string;
  merchant_name: string;
  merchant_address_line: string;
  merchant_latitude: number;
  merchant_longitude: number;
  delivery_latitude: number;
  delivery_longitude: number;
  delivery_address_line: string;
  delivery_fee: number;
  total: number;
  payment_method: PaymentMethod;
  distance_meters: number;
  created_at: string;
}

/* -------------------------------------------------------------------------- */
/* Resultados compuestos para el panel web                                     */
/* -------------------------------------------------------------------------- */

export interface OrderWithItems extends OrderRow {
  order_items: ProductOrderLine[];
}

export interface ProductOrderLine {
  id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  notes: string | null;
}

export interface MerchantDashboardMetrics {
  pendingOrders: number;
  activeOrders: number;
  deliveredToday: number;
  revenueToday: number;
}

export interface CartTotals {
  subtotal: number;
  deliveryFee: number;
  total: number;
  itemCount: number;
}

export type ProductInput = Pick<
  ProductRow,
  'name' | 'description' | 'price' | 'category_id' | 'image_url' | 'is_available'
>;

export interface OrderStatusUpdateInput {
  orderId: string;
  status: Extract<OrderStatus, 'aceptado' | 'listo_para_recoger' | 'en_camino' | 'entregado' | 'cancelado'>;
  reason?: string;
}
