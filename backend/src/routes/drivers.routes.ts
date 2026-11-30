import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler';
import { badRequest, notFound } from '../http/errors';
import { findDriverLocation, listDrivers } from '../services/drivers.service';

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
