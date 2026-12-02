import { Router } from 'express';
import { z } from 'zod';

import { asyncHandler } from '../http/async-handler';
import { unauthorized } from '../http/errors';
import { parseBody } from '../http/validate';
import { authenticate, registerUser } from '../services/auth.service';

const loginSchema = z.object({
  email: z.string().trim().email('Email inválido.'),
  password: z.string().min(1, 'La contraseña es obligatoria.'),
});

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Ingresá tu nombre completo.'),
  email: z.string().trim().email('Email inválido.'),
  phone: z.string().trim().max(40, 'Teléfono inválido.').optional().nullable(),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
  role: z.enum(['cliente', 'repartidor']).optional(),
});

export const authRouter = Router();

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const input = parseBody(registerSchema, req.body);
    const user = await registerUser(input);

    res.status(201).json({ user });
  }),
);

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = parseBody(loginSchema, req.body);
    const user = await authenticate(email, password);

    if (!user) throw unauthorized('Email o contraseña incorrectos.');

    res.json({ user });
  }),
);
