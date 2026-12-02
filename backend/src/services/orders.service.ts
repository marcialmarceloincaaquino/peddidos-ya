import {
  LALLAGUA_CENTER,
  canTransition,
  formatDistance,
  haversineDistanceMeters,
} from '@pedidos-ya/shared';
import type {
  ApiCreateOrderRequest,
  ApiOrder,
  ApiOrderItem,
  ApiUpdateOrderStatusRequest,
  OrderStatus,
} from '@pedidos-ya/shared';

import { pool, query } from '../db/pool';
import { badRequest, conflict, notFound } from '../http/errors';
import { roundMoney } from '../utils/money';

/**
 * Radio máximo de cobertura desde el centro de Llallagua.
 * Temporalmente ampliado a 500 km para pruebas con coordenadas GPS lejanas.
 * Volver al valor real (p. ej. 50 km) cuando termine la fase de pruebas.
 */
const MAX_DELIVERY_RADIUS_METERS = 500_000;

interface OrderListFilters {
  status?: OrderStatus[];
  customerId?: string;
  driverId?: string;
  storeId?: string;
  limit?: number;
}

interface OrderRow {
  id: string;
  customer_id: string;
  store_id: string;
  driver_id: string | null;
  status: OrderStatus;
  payment_method: ApiOrder['payment_method'];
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
  created_at: Date;
  store_name: string | null;
  store_latitude: number | null;
  store_longitude: number | null;
  customer_name: string | null;
  driver_name: string | null;
  items: ApiOrderItem[] | null;
}

interface ProductForOrderRow {
  id: string;
  name: string;
  price: number;
  is_available: boolean;
}

const ORDER_SELECT = `
  select
    o.id,
    o.customer_id,
    o.store_id,
    o.driver_id,
    o.status,
    o.payment_method,
    o.cash_tendered::float8 as cash_tendered,
    o.qr_receipt_url,
    o.delivery_address,
    o.delivery_zone,
    o.delivery_reference,
    st_y(o.delivery_location::geometry) as delivery_latitude,
    st_x(o.delivery_location::geometry) as delivery_longitude,
    o.subtotal::float8 as subtotal,
    o.delivery_fee::float8 as delivery_fee,
    o.total::float8 as total,
    o.cancellation_reason,
    o.created_at,
    s.name as store_name,
    st_y(s.location::geometry) as store_latitude,
    st_x(s.location::geometry) as store_longitude,
    cu.full_name as customer_name,
    du.full_name as driver_name,
    coalesce(items.items, '[]'::json) as items
  from orders o
  join stores s on s.id = o.store_id
  join users cu on cu.id = o.customer_id
  left join users du on du.id = o.driver_id
  left join lateral (
    select json_agg(
      json_build_object(
        'id', oi.id,
        'product_id', oi.product_id,
        'product_name', coalesce(p.name, 'Producto'),
        'unit_price', oi.unit_price::float8,
        'quantity', oi.quantity,
        'line_total', (oi.unit_price * oi.quantity)::float8,
        'notes', oi.notes
      )
      order by oi.id
    ) as items
    from order_items oi
    left join products p on p.id = oi.product_id
    where oi.order_id = o.id
  ) items on true
`;

function toApiOrder(row: OrderRow): ApiOrder {
  return {
    ...row,
    created_at: new Date(row.created_at).toISOString(),
    items: (row.items ?? []).map((item) => ({
      ...item,
      unit_price: Number(item.unit_price),
      quantity: Number(item.quantity),
      line_total: Number(item.line_total),
    })),
  };
}

export async function listOrders(filters: OrderListFilters = {}): Promise<ApiOrder[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status && filters.status.length > 0) {
    params.push(filters.status);
    conditions.push(`o.status = any($${params.length}::order_status[])`);
  }
  if (filters.customerId) {
    params.push(filters.customerId);
    conditions.push(`o.customer_id = $${params.length}`);
  }
  if (filters.driverId) {
    params.push(filters.driverId);
    conditions.push(`o.driver_id = $${params.length}`);
  }
  if (filters.storeId) {
    params.push(filters.storeId);
    conditions.push(`o.store_id = $${params.length}`);
  }

  params.push(filters.limit ?? 100);

  const where = conditions.length > 0 ? `where ${conditions.join(' and ')}` : '';
  const result = await query<OrderRow>(
    `${ORDER_SELECT} ${where} order by o.created_at desc limit $${params.length}`,
    params,
  );

  return result.rows.map(toApiOrder);
}

export async function findOrderById(orderId: string): Promise<ApiOrder | null> {
  const result = await query<OrderRow>(`${ORDER_SELECT} where o.id = $1`, [orderId]);
  const row = result.rows[0];
  return row ? toApiOrder(row) : null;
}

export async function createOrder(input: ApiCreateOrderRequest): Promise<ApiOrder> {
  const client = await pool.connect();

  try {
    await client.query('begin');

    const distanceMeters = haversineDistanceMeters(LALLAGUA_CENTER, {
      latitude: input.latitude,
      longitude: input.longitude,
    });

    if (distanceMeters > MAX_DELIVERY_RADIUS_METERS) {
      const message =
        `La dirección está fuera del área de cobertura de Llallagua ` +
        `(distancia: ${formatDistance(distanceMeters)}, máximo: ` +
        `${formatDistance(MAX_DELIVERY_RADIUS_METERS)}).`;

      console.error('[orders] Validación de cobertura rechazada:', {
        message,
        latitude: input.latitude,
        longitude: input.longitude,
        distanceMeters,
        maxRadiusMeters: MAX_DELIVERY_RADIUS_METERS,
        customerId: input.customer_id,
        storeId: input.store_id,
      });

      throw badRequest(message);
    }

    const storeResult = await client.query<{
      id: string;
      is_open: boolean;
      delivery_fee: number;
    }>(
      `select id, is_open, delivery_fee::float8 as delivery_fee from stores where id = $1 for share`,
      [input.store_id],
    );
    const store = storeResult.rows[0];

    if (!store) throw notFound('El comercio no existe.');
    if (!store.is_open) throw conflict('El comercio está cerrado en este momento.');

    const productIds = [...new Set(input.items.map((item) => item.product_id))];
    if (productIds.length === 0) throw badRequest('El pedido debe tener al menos un producto.');

    const productsResult = await client.query<ProductForOrderRow>(
      `select id, name, price::float8 as price, is_available
         from products
        where store_id = $1
          and id = any($2::uuid[])`,
      [input.store_id, productIds],
    );

    const products = new Map(productsResult.rows.map((product) => [product.id, product]));

    const lines = input.items.map((item) => {
      const product = products.get(item.product_id);
      if (!product) {
        throw badRequest(`El producto ${item.product_id} no pertenece a este comercio.`);
      }
      if (!product.is_available) {
        throw conflict(`El producto "${product.name}" no está disponible.`);
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) {
        throw badRequest(`Cantidad inválida para "${product.name}".`);
      }

      return {
        productId: product.id,
        unitPrice: Number(product.price),
        quantity: item.quantity,
        notes: item.notes ?? null,
        lineTotal: roundMoney(Number(product.price) * item.quantity),
      };
    });

    const subtotal = roundMoney(lines.reduce((total, line) => total + line.lineTotal, 0));
    const deliveryFee = roundMoney(Number(store.delivery_fee));
    const total = roundMoney(subtotal + deliveryFee);

    if (input.payment_method === 'efectivo') {
      if (input.cash_tendered == null) {
        throw badRequest('Debes indicar con cuánto billete paga el cliente (efectivo).');
      }
      if (input.cash_tendered < total) {
        throw badRequest('El efectivo recibido no alcanza para cubrir el total del pedido.');
      }
    }

    const orderResult = await client.query<{ id: string }>(
      `insert into orders (
         customer_id, store_id, status, payment_method, cash_tendered, qr_receipt_url,
         delivery_address, delivery_zone, delivery_reference, delivery_location,
         subtotal, delivery_fee, total
       ) values (
         $1, $2, 'pendiente', $3, $4, $5, $6, $7, $8,
         st_setsrid(st_makepoint($10, $9), 4326)::geography,
         $11, $12, $13
       )
       returning id`,
      [
        input.customer_id,
        input.store_id,
        input.payment_method,
        input.cash_tendered ?? null,
        input.qr_receipt_url ?? null,
        input.delivery_address,
        input.delivery_zone ?? null,
        input.delivery_reference ?? null,
        input.latitude,
        input.longitude,
        subtotal,
        deliveryFee,
        total,
      ],
    );

    const orderId = orderResult.rows[0]?.id;
    if (!orderId) throw new Error('No se pudo crear el pedido.');

    for (const line of lines) {
      await client.query(
        `insert into order_items (order_id, product_id, quantity, unit_price, notes)
         values ($1, $2, $3, $4, $5)`,
        [orderId, line.productId, line.quantity, line.unitPrice, line.notes],
      );
    }

    await client.query('commit');

    const created = await findOrderById(orderId);
    if (!created) throw new Error('El pedido se creó pero no se pudo recuperar.');
    return created;
  } catch (error) {
    console.error('[orders] Error al crear el pedido:', {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      customerId: input.customer_id,
      storeId: input.store_id,
      latitude: input.latitude,
      longitude: input.longitude,
    });

    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function attachPaymentProof(orderId: string, proofUrl: string): Promise<ApiOrder> {
  const result = await query(
    `update orders set qr_receipt_url = $2 where id = $1 returning id`,
    [orderId, proofUrl],
  );

  if (result.rowCount === 0) throw notFound('El pedido no existe.');

  const updated = await findOrderById(orderId);
  if (!updated) throw notFound('El pedido no existe.');
  return updated;
}

export async function updateOrderStatus(
  orderId: string,
  input: ApiUpdateOrderStatusRequest,
): Promise<ApiOrder> {
  const currentResult = await query<{ status: OrderStatus; driver_id: string | null }>(
    `select status, driver_id from orders where id = $1`,
    [orderId],
  );
  const current = currentResult.rows[0];

  if (!current) throw notFound('El pedido no existe.');

  if (!canTransition(current.status, input.status)) {
    throw conflict(`No se puede pasar de "${current.status}" a "${input.status}".`);
  }

  const driverId = input.driver_id ?? current.driver_id;

  if (input.status === 'en_camino' && !driverId) {
    throw badRequest('Un pedido en camino necesita un repartidor asignado.');
  }

  const reason = input.reason?.trim() ?? '';
  if (input.status === 'cancelado' && reason.length === 0) {
    throw badRequest('Cancelar un pedido requiere un motivo.');
  }

  await query(
    `update orders
        set status = $2::order_status,
            driver_id = $3,
            cancellation_reason = case when $2::order_status = 'cancelado' then $4 else cancellation_reason end
      where id = $1`,
    [orderId, input.status, driverId, input.status === 'cancelado' ? reason : null],
  );

  const updated = await findOrderById(orderId);
  if (!updated) throw notFound('El pedido no existe.');
  return updated;
}
