import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler';
import { badRequest, notFound } from '../http/errors';
import { findUserById } from '../services/users.service';

export const usersRouter = Router();

usersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) throw badRequest('Id de usuario inválido.');

    const user = await findUserById(id.data);
    if (!user) throw notFound('El usuario no existe.');

    res.json(user);
  }),
);
