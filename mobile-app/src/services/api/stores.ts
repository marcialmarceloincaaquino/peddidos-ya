import type { StoreProduct, StoreSummary } from '@pedidos-ya/shared';

import { api } from '@/lib/api';

export function fetchStores(): Promise<StoreSummary[]> {
  return api.get<StoreSummary[]>('/api/stores');
}

export function fetchStore(storeId: string): Promise<StoreSummary> {
  return api.get<StoreSummary>(`/api/stores/${storeId}`);
}

export function fetchStoreProducts(storeId: string): Promise<StoreProduct[]> {
  return api.get<StoreProduct[]>(`/api/stores/${storeId}/products`);
}
