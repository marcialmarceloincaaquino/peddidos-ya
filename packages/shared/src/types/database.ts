import type { OrderStatus } from '../domain/order-status';
import type { PaymentMethod, PaymentStatus } from '../domain/payment';
import type { UserRole } from '../domain/user-role';
import type {
  AvailableOrder,
  CreateOrderRpcArgs,
  NearbyDriver,
  NearbyMerchant,
  OrderQuote,
  QuoteOrderRpcArgs,
} from './api';
import type {
  CustomerAddressRow,
  DeliveryZoneRow,
  DriverLocationRow,
  DriverProfileRow,
  MerchantRow,
  OrderItemRow,
  OrderRow,
  OrderStatusHistoryRow,
  ProductCategoryRow,
  ProductRow,
  ProfileRow,
  VehicleType,
} from './models';
import type { Json } from './json';

/**
 * Tipo compatible con `supabase-js` (`createClient<Database>`).
 * Mantener sincronizado con `backend/supabase/migrations/*.sql`.
 * Se puede regenerar con `npm run db:types` (sobrescribe este archivo).
 */

type Table<Row extends object, Insert extends object, Update extends object = Partial<Insert>> = {
  Row: Row & Record<string, unknown>;
  Insert: Insert & Record<string, unknown>;
  Update: Update & Record<string, unknown>;
  Relationships: [];
};

type ProfileInsert = {
  id: string;
  role?: UserRole;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  created_at?: string;
  updated_at?: string;
};

type MerchantInsert = {
  id?: string;
  owner_id: string;
  name: string;
  description?: string | null;
  logo_url?: string | null;
  phone?: string | null;
  address_line: string;
  latitude: number;
  longitude: number;
  delivery_radius_meters?: number;
  qr_image_url?: string | null;
  is_active?: boolean;
  rating?: number;
  created_at?: string;
  updated_at?: string;
};

type ProductCategoryInsert = {
  id?: string;
  merchant_id: string;
  name: string;
  sort_order?: number;
  created_at?: string;
};

type ProductInsert = {
  id?: string;
  merchant_id: string;
  category_id?: string | null;
  name: string;
  description?: string | null;
  price: number;
  image_url?: string | null;
  is_available?: boolean;
  created_at?: string;
  updated_at?: string;
};

type CustomerAddressInsert = {
  id?: string;
  customer_id: string;
  label?: string;
  address_line: string;
  reference?: string | null;
  latitude: number;
  longitude: number;
  is_default?: boolean;
  created_at?: string;
};

type OrderInsert = {
  id?: string;
  code?: string;
  customer_id: string;
  merchant_id: string;
  driver_id?: string | null;
  status?: OrderStatus;
  payment_method: PaymentMethod;
  payment_status?: PaymentStatus;
  payment_proof_url?: string | null;
  subtotal?: number;
  delivery_fee?: number;
  total?: number;
  cash_received?: number | null;
  change_amount?: number | null;
  delivery_address_line: string;
  delivery_reference?: string | null;
  delivery_zone?: string | null;
  delivery_latitude: number;
  delivery_longitude: number;
  notes?: string | null;
  cancellation_reason?: string | null;
  accepted_at?: string | null;
  ready_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

type OrderItemInsert = {
  id?: string;
  order_id: string;
  product_id?: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  notes?: string | null;
  created_at?: string;
};

type OrderStatusHistoryInsert = {
  id?: number;
  order_id: string;
  status: OrderStatus;
  changed_by?: string | null;
  note?: string | null;
  created_at?: string;
};

type DriverProfileInsert = {
  id: string;
  vehicle_type?: VehicleType;
  is_available?: boolean;
  is_verified?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  last_location_at?: string | null;
  rating?: number;
  created_at?: string;
  updated_at?: string;
};

type DriverLocationInsert = {
  id?: number;
  driver_id: string;
  latitude: number;
  longitude: number;
  recorded_at?: string;
};

type DeliveryZoneInsert = {
  id?: string;
  merchant_id: string;
  name: string;
  delivery_fee?: number;
  min_order_total?: number;
  is_active?: boolean;
  created_at?: string;
};

type Fn<Args extends object, Returns> = {
  Args: Args & Record<string, unknown>;
  Returns: Returns;
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow, ProfileInsert>;
      merchants: Table<MerchantRow, MerchantInsert>;
      product_categories: Table<ProductCategoryRow, ProductCategoryInsert>;
      products: Table<ProductRow, ProductInsert>;
      customer_addresses: Table<CustomerAddressRow, CustomerAddressInsert>;
      orders: Table<OrderRow, OrderInsert>;
      order_items: Table<OrderItemRow, OrderItemInsert>;
      order_status_history: Table<OrderStatusHistoryRow, OrderStatusHistoryInsert>;
      driver_profiles: Table<DriverProfileRow, DriverProfileInsert>;
      driver_locations: Table<DriverLocationRow, DriverLocationInsert>;
      delivery_zones: Table<DeliveryZoneRow, DeliveryZoneInsert>;
    };
    Views: Record<string, never>;
    Functions: {
      create_order: Fn<CreateOrderRpcArgs, string>;
      nearby_merchants: Fn<
        { p_lat: number; p_lng: number; p_radius_meters?: number },
        NearbyMerchant[]
      >;
      nearby_drivers: Fn<
        { p_lat: number; p_lng: number; p_radius_meters?: number },
        NearbyDriver[]
      >;
      available_orders_for_driver: Fn<
        { p_lat: number; p_lng: number; p_radius_meters?: number },
        AvailableOrder[]
      >;
      merchant_accept_order: Fn<{ p_order_id: string }, undefined>;
      merchant_mark_ready: Fn<{ p_order_id: string }, undefined>;
      driver_accept_order: Fn<{ p_order_id: string }, undefined>;
      driver_mark_delivered: Fn<{ p_order_id: string }, undefined>;
      cancel_order: Fn<{ p_order_id: string; p_reason: string }, undefined>;
      confirm_order_payment: Fn<{ p_order_id: string; p_approved: boolean }, undefined>;
      quote_order: Fn<QuoteOrderRpcArgs, OrderQuote>;
      driver_update_location: Fn<{ p_lat: number; p_lng: number }, undefined>;
      set_driver_availability: Fn<{ p_available: boolean }, undefined>;
      attach_payment_proof: Fn<{ p_order_id: string; p_proof_url: string }, undefined>;
    };
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      payment_method: PaymentMethod;
      payment_status: PaymentStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];

export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];

export type JsonValue = Json;
