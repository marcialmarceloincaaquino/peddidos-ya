import type { IncomingMessage, ServerResponse } from 'node:http';

import type { Express, Request, Response } from 'express';

import { createApp } from '../src/app';

// La app se crea de forma perezosa: si falla el arranque (por ejemplo, una
// variable de entorno ausente) el error se reporta como JSON en lugar de
// romper la carga del módulo y devolver un 500 opaco.
let app: Express | null = null;

function getApp(): Express {
  if (!app) {
    app = createApp();
  }
  return app;
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  try {
    const expressApp = getApp();
    expressApp(req as unknown as Request, res as unknown as Response);
  } catch (error) {
    console.error('ERROR_INIT_API:', error);

    if (res.headersSent) {
      res.end();
      return;
    }

    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        ok: false,
        message: 'Error al inicializar la API.',
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}
