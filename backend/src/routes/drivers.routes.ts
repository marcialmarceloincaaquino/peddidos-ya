import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler';
import { badRequest, notFound } from '../http/errors';
import { parseBody } from '../http/validate';
import {
  findDriverLocation,
  listDrivers,
  updateDriverLocation,
} from '../services/drivers.service';

const driverIdSchema = z.string().uuid('El id del repartidor debe ser un UUID.');

const updateLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const driversRouter = Router();

driversRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const drivers = await listDrivers();
    res.json(drivers);
  }),
);

driversRouter.get(
  '/:id/location',
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) throw badRequest('Id de repartidor inválido.');

    const location = await findDriverLocation(id.data);
    if (!location) throw notFound('El repartidor no tiene ubicación registrada.');

    res.json(location);
  }),
);

driversRouter.patch(
  '/:id/location',
  asyncHandler(async (req, res) => {
    const id = driverIdSchema.safeParse(req.params.id);
    if (!id.success) throw badRequest('Id de repartidor inválido.');

    const input = parseBody(updateLocationSchema, req.body);
    const location = await updateDriverLocation(id.data, input);
    if (!location) throw notFound('El perfil del repartidor no existe.');

    res.json(location);
  }),
);
