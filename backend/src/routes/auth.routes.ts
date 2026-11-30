import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler';
import { unauthorized } from '../http/errors';
import { parseBody } from '../http/validate';
import { authenticate } from '../services/auth.service';

const loginSchema = z.object({
  email: z.string().trim().email('Email inválido.'),
  password: z.string().min(1, 'La contraseña es obligatoria.'),
});

export const authRouter = Router();

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = parseBody(loginSchema, req.body);
    const user = await authenticate(email, password);

    if (!user) throw unauthorized('Email o contraseña incorrectos.');

    res.json({ user });
  }),
);
