import { Router } from 'express';
import type { Response } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler';
import { badRequest, HttpError, notFound } from '../http/errors';
import { parseBody, parseQuery } from '../http/validate';
import {
  findStoreById,
  listStoreProducts,
  listStores,
  updateStore,
  updateStoreQr,
} from '../services/stores.service';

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

/**
 * Registra el error real de la consulta SQL y devuelve su mensaje exacto.
 * Se usa en los handlers que dependen de la base de datos para no ocultar
 * fallos de PostGIS/permisos detrás de un genérico "Error interno".
 */
function sendStoresDbError(res: Response, error: unknown): void {
  console.error('ERROR_DB_STORES:', error);
  res.status(500).json({
    ok: false,
    error: error instanceof Error ? error.message : String(error),
  });
}

storesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = parseQuery(listQuerySchema, req.query);

    try {
      const stores = await listStores({
        ownerId: query.owner_id,
        includeClosed: query.include_closed,
      });
      res.json(stores);
    } catch (error) {
      sendStoresDbError(res, error);
    }
  }),
);

storesRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    try {
      const store = await findStoreById(parsed.data);
      if (!store) throw notFound('El comercio no existe.');

      res.json(store);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      sendStoresDbError(res, error);
    }
  }),
);

storesRouter.get(
  '/:id/products',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    const query = parseQuery(productsQuerySchema, req.query);

    try {
      const store = await findStoreById(parsed.data);
      if (!store) throw notFound('El comercio no existe.');

      const products = await listStoreProducts(parsed.data, query.all);
      res.json(products);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      sendStoresDbError(res, error);
    }
  }),
);

storesRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    const input = parseBody(updateStoreSchema, req.body);

    try {
      const store = await updateStore(parsed.data, input);
      if (!store) throw notFound('El comercio no existe.');

      res.json(store);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      sendStoresDbError(res, error);
    }
  }),
);

storesRouter.patch(
  '/:id/qr',
  asyncHandler(async (req, res) => {
    const parsed = storeIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de comercio inválido.');

    const input = parseBody(updateQrSchema, req.body);

    try {
      const store = await updateStoreQr(parsed.data, input.qr_image_url);
      if (!store) throw notFound('El comercio no existe.');

      res.json(store);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      sendStoresDbError(res, error);
    }
  }),
);
