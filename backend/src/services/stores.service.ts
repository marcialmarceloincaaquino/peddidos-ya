import type {
  ApiUpdateStoreRequest,
  StoreProduct,
  StoreSummary,
} from '@pedidos-ya/shared';

import { query } from '../db/pool.js';

const STORE_SELECT = `
  select
    s.id,
    s.owner_id,
    s.name,
    s.description,
    s.category,
    s.address as address_line,
    st_y(s.location::geometry) as latitude,
    st_x(s.location::geometry) as longitude,
    s.is_open,
    s.delivery_fee::float8 as delivery_fee,
    s.qr_image_url
  from stores s
`;

export interface ListStoresFilters {
  ownerId?: string;
  includeClosed?: boolean;
}

export async function listStores(filters: ListStoresFilters = {}): Promise<StoreSummary[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!filters.includeClosed) {
    conditions.push('s.is_open = true');
  }
  if (filters.ownerId) {
    params.push(filters.ownerId);
    conditions.push(`s.owner_id = $${params.length}`);
  }

  const where = conditions.length > 0 ? `where ${conditions.join(' and ')}` : '';
  const result = await query<StoreSummary>(
    `${STORE_SELECT} ${where} order by s.name asc`,
    params,
  );
  return result.rows;
}

export async function findStoreById(storeId: string): Promise<StoreSummary | null> {
  const result = await query<StoreSummary>(`${STORE_SELECT} where s.id = $1`, [storeId]);
  return result.rows[0] ?? null;
}

export async function listStoreProducts(
  storeId: string,
  includeUnavailable = false,
): Promise<StoreProduct[]> {
  const availability = includeUnavailable ? '' : 'and is_available = true';

  const result = await query<StoreProduct>(
    `select id, store_id, name, description, price::float8 as price, image_url, is_available
       from products
      where store_id = $1
        ${availability}
      order by name asc`,
    [storeId],
  );
  return result.rows;
}

export async function updateStore(
  storeId: string,
  input: ApiUpdateStoreRequest,
): Promise<StoreSummary | null> {
  const fields: string[] = [];
  const params: unknown[] = [];

  const textFields: Array<keyof ApiUpdateStoreRequest> = [
    'name',
    'description',
    'category',
    'address',
  ];

  for (const field of textFields) {
    const value = input[field];
    if (value === undefined) continue;
    params.push(value);
    fields.push(`${field} = $${params.length}`);
  }

  if (input.delivery_fee !== undefined) {
    params.push(input.delivery_fee);
    fields.push(`delivery_fee = $${params.length}`);
  }

  if (input.is_open !== undefined) {
    params.push(input.is_open);
    fields.push(`is_open = $${params.length}`);
  }

  if (input.latitude !== undefined && input.longitude !== undefined) {
    params.push(input.longitude, input.latitude);
    fields.push(
      `location = st_setsrid(st_makepoint($${params.length - 1}, $${params.length}), 4326)::geography`,
    );
  }

  if (fields.length === 0) {
    return findStoreById(storeId);
  }

  params.push(storeId);
  const result = await query<{ id: string }>(
    `update stores set ${fields.join(', ')} where id = $${params.length} returning id`,
    params,
  );

  if (result.rowCount === 0) return null;
  return findStoreById(storeId);
}

export async function updateStoreQr(
  storeId: string,
  qrImageUrl: string | null,
): Promise<StoreSummary | null> {
  const result = await query<{ id: string }>(
    `update stores set qr_image_url = $2 where id = $1 returning id`,
    [storeId, qrImageUrl],
  );

  if (result.rowCount === 0) return null;
  return findStoreById(storeId);
}
