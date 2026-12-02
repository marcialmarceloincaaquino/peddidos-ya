import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function badRequest(message: string, details?: unknown): HttpError {
  return new HttpError(400, message, details);
}

export function unauthorized(message = 'Credenciales inválidas.'): HttpError {
  return new HttpError(401, message);
}

export function notFound(message = 'Recurso no encontrado.'): HttpError {
  return new HttpError(404, message);
}

export function conflict(message: string, details?: unknown): HttpError {
  return new HttpError(409, message, details);
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: { message: 'Ruta no encontrada.' } });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof HttpError) {
    console.error(`[backend] Error de validación/negocio (${error.statusCode}):`, {
      message: error.message,
      details: error.details,
    });

    res.status(error.statusCode).json({
      error: { message: error.message, details: error.details },
    });
    return;
  }

  if (error instanceof ZodError) {
    console.error('[backend] Error de validación (400):', error.flatten());

    res.status(400).json({
      error: {
        message: 'Datos inválidos.',
        details: error.flatten().fieldErrors,
      },
    });
    return;
  }

  console.error('[backend] Error no controlado:', error);
  res.status(500).json({ error: { message: 'Error interno del servidor.' } });
}
