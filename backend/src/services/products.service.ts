import type {
  ApiCreateProductRequest,
  ApiUpdateProductRequest,
  StoreProduct,
} from '@pedidos-ya/shared';

import { query } from '../db/pool.js';

const PRODUCT_SELECT = `
  select id, store_id, name, description, price::float8 as price, image_url, is_available
  from products
`;

export interface ListProductsFilters {
  storeId?: string;
  includeUnavailable?: boolean;
}

export async function listProducts(
  filters: ListProductsFilters = {},
): Promise<StoreProduct[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.storeId) {
    params.push(filters.storeId);
    conditions.push(`store_id = $${params.length}`);
  }
  if (!filters.includeUnavailable) {
    conditions.push('is_available = true');
  }

  const where = conditions.length > 0 ? `where ${conditions.join(' and ')}` : '';
  const result = await query<StoreProduct>(
    `${PRODUCT_SELECT} ${where} order by name asc`,
    params,
  );
  return result.rows;
}

export async function findProductById(productId: string): Promise<StoreProduct | null> {
  const result = await query<StoreProduct>(`${PRODUCT_SELECT} where id = $1`, [productId]);
  return result.rows[0] ?? null;
}

export async function createProduct(
  input: ApiCreateProductRequest,
): Promise<StoreProduct> {
  const result = await query<StoreProduct>(
    `insert into products (store_id, name, description, price, image_url, is_available)
     values ($1, $2, $3, $4, $5, $6)
     returning id, store_id, name, description, price::float8 as price, image_url, is_available`,
    [
      input.store_id,
      input.name,
      input.description ?? null,
      input.price,
      input.image_url ?? null,
      input.is_available ?? true,
    ],
  );

  return result.rows[0]!;
}

export async function updateProduct(
  productId: string,
  input: ApiUpdateProductRequest,
): Promise<StoreProduct | null> {
  const fields: string[] = [];
  const params: unknown[] = [];

  if (input.name !== undefined) {
    params.push(input.name);
    fields.push(`name = $${params.length}`);
  }
  if (input.description !== undefined) {
    params.push(input.description);
    fields.push(`description = $${params.length}`);
  }
  if (input.price !== undefined) {
    params.push(input.price);
    fields.push(`price = $${params.length}`);
  }
  if (input.image_url !== undefined) {
    params.push(input.image_url);
    fields.push(`image_url = $${params.length}`);
  }
  if (input.is_available !== undefined) {
    params.push(input.is_available);
    fields.push(`is_available = $${params.length}`);
  }

  if (fields.length === 0) {
    return findProductById(productId);
  }

  params.push(productId);
  const result = await query<{ id: string }>(
    `update products set ${fields.join(', ')} where id = $${params.length} returning id`,
    params,
  );

  if (result.rowCount === 0) return null;
  return findProductById(productId);
}

export async function deleteProduct(productId: string): Promise<boolean> {
  const result = await query(`delete from products where id = $1`, [productId]);
  return (result.rowCount ?? 0) > 0;
}
