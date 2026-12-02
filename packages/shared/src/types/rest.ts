import type { OrderStatus } from '../domain/order-status';
import type { PaymentMethod } from '../domain/payment';
import type { SelfSignupRole, UserRole } from '../domain/user-role';
import type { VehicleType } from './models';

/**
 * Contrato REST del backend Express (`/api/*`).
 * Es la fuente de verdad compartida entre backend y app móvil.
 */

export interface ApiUser {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  user: ApiUser;
}

export interface ApiRegisterInput {
  full_name: string;
  email: string;
  phone?: string | null;
  password: string;
  /** La app de clientes siempre envía `cliente`. */
  role?: SelfSignupRole;
}

export type RegisterResult = LoginResult;

export interface StoreSummary {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  category: string | null;
  address_line: string;
  latitude: number;
  longitude: number;
  is_open: boolean;
  delivery_fee: number;
  qr_image_url: string | null;
}

export interface StoreProduct {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
}

export interface ApiCreateProductRequest {
  store_id: string;
  name: string;
  description?: string | null;
  price: number;
  image_url?: string | null;
  is_available?: boolean;
}

export type ApiUpdateProductRequest = Partial<Omit<ApiCreateProductRequest, 'store_id'>> & {
  description?: string | null;
  image_url?: string | null;
};

export interface ApiUpdateStoreRequest {
  name?: string;
  description?: string | null;
  category?: string | null;
  address?: string;
  latitude?: number;
  longitude?: number;
  is_open?: boolean;
  delivery_fee?: number;
}

export interface ApiUpdateStoreQrRequest {
  qr_image_url: string | null;
}

export interface ApiDriverSummary {
  id: string;
  full_name: string;
  phone: string | null;
  vehicle_type: VehicleType;
  license_plate: string | null;
  is_online: boolean;
  latitude: number | null;
  longitude: number | null;
  updated_at: string | null;
}

export interface ApiUpdateDriverLocationRequest {
  latitude: number;
  longitude: number;
}

export interface ApiDriverLocation {
  latitude: number;
  longitude: number;
  recorded_at: string;
}

export interface ApiCreateOrderItem {
  product_id: string;
  quantity: number;
  notes?: string | null;
}

export interface ApiCreateOrderRequest {
  customer_id: string;
  store_id: string;
  items: ApiCreateOrderItem[];
  payment_method: PaymentMethod;
  /** Obligatorio si `payment_method === 'efectivo'`. */
  cash_tendered?: number | null;
  qr_receipt_url?: string | null;
  delivery_address: string;
  /** Zona o barrio de referencia de Llallagua (id de LALLAGUA_ZONES). */
  delivery_zone?: string | null;
  /** Referencia visual de la casa, muy útil en Llallagua. */
  delivery_reference?: string | null;
  latitude: number;
  longitude: number;
}

export interface ApiOrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  notes: string | null;
}

export interface ApiOrder {
  id: string;
  customer_id: string;
  store_id: string;
  driver_id: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod;
  cash_tendered: number | null;
  qr_receipt_url: string | null;
  delivery_address: string;
  delivery_zone: string | null;
  delivery_reference: string | null;
  delivery_latitude: number;
  delivery_longitude: number;
  subtotal: number;
  delivery_fee: number;
  total: number;
  cancellation_reason: string | null;
  created_at: string;
  store_name: string | null;
  store_latitude: number | null;
  store_longitude: number | null;
  customer_name: string | null;
  driver_name: string | null;
  items: ApiOrderItem[];
}

export interface ApiUpdateOrderStatusRequest {
  status: OrderStatus;
  reason?: string | null;
  driver_id?: string | null;
}
