import type {
  ApiCreateOrderRequest,
  ApiOrder,
  ApiUpdateOrderStatusRequest,
  OrderStatus,
} from '@pedidos-ya/shared';

import { api, buildQuery } from '@/lib/api';

interface ListOrdersFilters {
  status?: OrderStatus[];
  customerId?: string;
  driverId?: string;
  storeId?: string;
  limit?: number;
}

export function createOrder(input: ApiCreateOrderRequest): Promise<ApiOrder> {
  return api.post<ApiOrder>('/api/orders', input);
}

export function fetchOrders(filters: ListOrdersFilters = {}): Promise<ApiOrder[]> {
  return api.get<ApiOrder[]>(
    `/api/orders${buildQuery({
      status: filters.status?.join(','),
      customer_id: filters.customerId,
      driver_id: filters.driverId,
      store_id: filters.storeId,
      limit: filters.limit,
    })}`,
  );
}

export function fetchOrder(orderId: string): Promise<ApiOrder> {
  return api.get<ApiOrder>(`/api/orders/${orderId}`);
}

export function updateOrderStatus(
  orderId: string,
  input: ApiUpdateOrderStatusRequest,
): Promise<ApiOrder> {
  return api.patch<ApiOrder>(`/api/orders/${orderId}/status`, input);
}
