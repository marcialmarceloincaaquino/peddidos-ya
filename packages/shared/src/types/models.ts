import type { OrderStatus } from '../domain/order-status';
import type { PaymentMethod, PaymentStatus } from '../domain/payment';
import type { UserRole } from '../domain/user-role';

/** Filas tal como las devuelve PostgREST (snake_case). */

export interface ProfileRow {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface MerchantRow {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  phone: string | null;
  address_line: string;
  latitude: number;
  longitude: number;
  delivery_radius_meters: number;
  qr_image_url: string | null;
  is_active: boolean;
  rating: number;
  created_at: string;
  updated_at: string;
}

export interface ProductCategoryRow {
  id: string;
  merchant_id: string;
  name: string;
  sort_order: number;
  created_at: string;
}

export interface ProductRow {
  id: string;
  merchant_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerAddressRow {
  id: string;
  customer_id: string;
  label: string;
  address_line: string;
  reference: string | null;
  latitude: number;
  longitude: number;
  is_default: boolean;
  created_at: string;
}

export interface OrderRow {
  id: string;
  code: string;
  customer_id: string;
  merchant_id: string;
  driver_id: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_proof_url: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  cash_received: number | null;
  change_amount: number | null;
  delivery_address_line: string;
  delivery_reference: string | null;
  delivery_zone: string | null;
  delivery_latitude: number;
  delivery_longitude: number;
  notes: string | null;
  cancellation_reason: string | null;
  accepted_at: string | null;
  ready_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  notes: string | null;
  created_at: string;
}

export interface OrderStatusHistoryRow {
  id: number;
  order_id: string;
  status: OrderStatus;
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

export type VehicleType = 'moto' | 'bicicleta' | 'auto' | 'a_pie';

export const VEHICLE_TYPES: readonly VehicleType[] = ['moto', 'bicicleta', 'auto', 'a_pie'];

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  moto: 'Moto',
  bicicleta: 'Bicicleta',
  auto: 'Auto',
  a_pie: 'A pie',
};

export interface DriverProfileRow {
  id: string;
  vehicle_type: VehicleType;
  is_available: boolean;
  is_verified: boolean;
  latitude: number | null;
  longitude: number | null;
  last_location_at: string | null;
  rating: number;
  created_at: string;
  updated_at: string;
}

export interface DriverLocationRow {
  id: number;
  driver_id: string;
  latitude: number;
  longitude: number;
  recorded_at: string;
}

export interface DeliveryZoneRow {
  id: string;
  merchant_id: string;
  name: string;
  delivery_fee: number;
  min_order_total: number;
  is_active: boolean;
  created_at: string;
}

/* -------------------------------------------------------------------------- */
/* Tipos compuestos usados por la UI                                           */
/* -------------------------------------------------------------------------- */

export interface MerchantSummary {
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
  qr_image_url?: string | null;
}

export interface OrderWithRelations extends OrderRow {
  merchant?: MerchantSummary | null;
  customer?: Pick<ProfileRow, 'id' | 'full_name' | 'phone' | 'avatar_url'> | null;
  driver?: Pick<ProfileRow, 'id' | 'full_name' | 'phone' | 'avatar_url'> | null;
  order_items?: OrderItemRow[];
  order_status_history?: OrderStatusHistoryRow[];
}

export interface CartLine {
  product: ProductRow;
  quantity: number;
}
