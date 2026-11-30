import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler.js';
import { badRequest, notFound } from '../http/errors.js';
import { parseBody, parseQuery } from '../http/validate.js';
import {
  createProduct,
  deleteProduct,
  findProductById,
  listProducts,
  updateProduct,
} from '../services/products.service.js';
import { findStoreById } from '../services/stores.service.js';

const productIdSchema = z.string().uuid('El id del producto debe ser un UUID.');

const listQuerySchema = z.object({
  store_id: z.string().uuid().optional(),
  all: z
    .enum(['1', 'true', '0', 'false'])
    .optional()
    .transform((value) => value === '1' || value === 'true'),
});

const createProductSchema = z.object({
  store_id: z.string().uuid(),
  name: z.string().trim().min(1, 'El nombre del producto es obligatorio.'),
  description: z.string().trim().nullish(),
  price: z.number().nonnegative('El precio no puede ser negativo.'),
  image_url: z.string().trim().url('La URL de la imagen es inválida.').nullish(),
  is_available: z.boolean().optional(),
});

const updateProductSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().trim().nullish(),
  price: z.number().nonnegative().optional(),
  image_url: z.string().trim().url('La URL de la imagen es inválida.').nullish(),
  is_available: z.boolean().optional(),
});

export const productsRouter = Router();

productsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = parseQuery(listQuerySchema, req.query);
    const products = await listProducts({
      storeId: query.store_id,
      includeUnavailable: query.all,
    });
    res.json(products);
  }),
);

productsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = productIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de producto inválido.');

    const product = await findProductById(parsed.data);
    if (!product) throw notFound('El producto no existe.');

    res.json(product);
  }),
);

productsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = parseBody(createProductSchema, req.body);

    const store = await findStoreById(input.store_id);
    if (!store) throw notFound('El comercio no existe.');

    const product = await createProduct(input);
    res.status(201).json(product);
  }),
);

productsRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = productIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de producto inválido.');

    const input = parseBody(updateProductSchema, req.body);
    const product = await updateProduct(parsed.data, input);
    if (!product) throw notFound('El producto no existe.');

    res.json(product);
  }),
);

productsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = productIdSchema.safeParse(req.params.id);
    if (!parsed.success) throw badRequest('Id de producto inválido.');

    const deleted = await deleteProduct(parsed.data);
    if (!deleted) throw notFound('El producto no existe.');

    res.status(204).send();
  }),
);
