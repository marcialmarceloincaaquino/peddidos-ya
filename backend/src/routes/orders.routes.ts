import { ORDER_STATUSES, isOrderStatus } from '@pedidos-ya/shared';
import type { OrderStatus } from '@pedidos-ya/shared';
import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler';
import { badRequest, notFound } from '../http/errors';
import { parseBody, parseQuery } from '../http/validate';
import {
  attachPaymentProof,
  createOrder,
  findOrderById,
  listOrders,
  updateOrderStatus,
} from '../services/orders.service';

const uuid = z.string().uuid();

const listQuerySchema = z.object({
  status: z.string().optional(),
  customer_id: uuid.optional(),
  driver_id: uuid.optional(),
  store_id: uuid.optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

const createOrderSchema = z.object({
  customer_id: uuid,
  store_id: uuid,
  items: z
    .array(
      z.object({
        product_id: uuid,
        quantity: z.number().int().min(1).max(100),
        notes: z.string().max(500).nullish(),
      }),
    )
    .min(1, 'El pedido debe tener al menos un producto.'),
  payment_method: z.enum(['efectivo', 'qr']),
  cash_tendered: z.number().nonnegative().nullish(),
  qr_receipt_url: z.string().url().nullish(),
  delivery_address: z.string().trim().min(5, 'La dirección es obligatoria.'),
  delivery_zone: z.string().trim().max(80).nullish(),
  delivery_reference: z.string().trim().max(300).nullish(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const updateStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  reason: z.string().max(500).nullish(),
  driver_id: uuid.nullish(),
});

const paymentProofSchema = z.object({
  qr_receipt_url: z.string().trim().min(1, 'El comprobante es obligatorio.'),
});

export const ordersRouter = Router();

ordersRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = parseQuery(listQuerySchema, req.query);

    let statuses: OrderStatus[] | undefined;
    if (query.status) {
      const raw = query.status
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);

      if (!raw.every(isOrderStatus)) {
        throw badRequest('Estado de pedido inválido.');
      }
      statuses = raw;
    }

    const orders = await listOrders({
      status: statuses,
      customerId: query.customer_id,
      driverId: query.driver_id,
      storeId: query.store_id,
      limit: query.limit,
    });

    res.json(orders);
  }),
);

ordersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) throw badRequest('Id de pedido inválido.');

    const order = await findOrderById(id.data);
    if (!order) throw notFound('El pedido no existe.');

    res.json(order);
  }),
);

ordersRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    try {
      const input = parseBody(createOrderSchema, req.body);
      const order = await createOrder(input);
      res.status(201).json(order);
    } catch (error) {
      console.error('[orders] POST /api/orders falló:', {
        body: req.body,
        error: error instanceof Error ? error.message : error,
      });
      throw error;
    }
  }),
);

ordersRouter.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) throw badRequest('Id de pedido inválido.');

    const input = parseBody(updateStatusSchema, req.body);
    const order = await updateOrderStatus(id.data, input);
    res.json(order);
  }),
);

ordersRouter.patch(
  '/:id/payment-proof',
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) throw badRequest('Id de pedido inválido.');

    const input = parseBody(paymentProofSchema, req.body);
    const order = await attachPaymentProof(id.data, input.qr_receipt_url);
    res.json(order);
  }),
);
