import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler.js';
import { badRequest, notFound } from '../http/errors.js';
import { parseBody, parseQuery } from '../http/validate.js';
import {
  findStoreById,
  listStoreProducts,
  listStores,
  updateStore,
  updateStoreQr,
} from '../services/stores.service.js';

const storeIdSchema = z.string().uuid('El id del comercio debe ser un UUID.');

const listQuerySchema = z.object({
  owner_id: z.string().uuid().optional(),
  include_closed: z
    .enum(['1', 'true', '0', 'false'])
    .optional()
    .transform((value) => value === '1' || value === 'true'),
});

const productsQuerySchema = z.object({
  all: z
    .enum(['1', 'true', '0', 'false'])
    .optional()
    .transform((value) => value === '1' || value === 'true'),
});

const updateStoreSchema = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio.').optional(),
    description: z.string().trim().nullish(),
    category: z.string().trim().max(80).nullish(),
    address: z.string().trim().min(5, 'La dirección es obligatoria.').optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    is_open: z.boolean().optional(),
    delivery_fee: z.number().nonnegative().optional(),
  })
  .refine(
    (value) =>
      (value.latitude === undefined) === (value.longitude === undefined),
    { message: 'Latitud y longitud deben enviarse juntas.' },
  );

const updateQrSchema = z.object({
  qr_image_url: z.string().trim().url('La URL del QR es inválida.').nullable(),
});

export const storesRouter = Router();

storesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = parseQuery(listQuerySchema, req.query);
    const stores = await listStores({
      ownerId: query.owner_id,
      includeClosed: query.include_closed,
    });
    res.json(stores);
  }),
);

storesRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    const store = await findStoreById(parsed.data);
    if (!store) throw notFound('El comercio no existe.');

    res.json(store);
  }),
);

storesRouter.get(
  '/:id/products',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    const query = parseQuery(productsQuerySchema, req.query);

    const store = await findStoreById(parsed.data);
    if (!store) throw notFound('El comercio no existe.');

    const products = await listStoreProducts(parsed.data, query.all);
    res.json(products);
  }),
);

storesRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    const input = parseBody(updateStoreSchema, req.body);
    const store = await updateStore(parsed.data, input);
    if (!store) throw notFound('El comercio no existe.');

    res.json(store);
  }),
);

storesRouter.patch(
  '/:id/qr',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    const input = parseBody(updateQrSchema, req.body);
    const store = await updateStoreQr(parsed.data, input.qr_image_url);
    if (!store) throw notFound('El comercio no existe.');

    res.json(store);
  }),
);
