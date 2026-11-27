import { roundMoney } from '../utils/money';

export const PAYMENT_METHODS = ['efectivo', 'qr'] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo contra entrega',
  qr: 'Transferencia QR',
};

export const PAYMENT_METHOD_DESCRIPTIONS: Record<PaymentMethod, string> = {
  efectivo: 'El cliente paga al repartidor al recibir. Registra con cuánto billete pagará.',
  qr: 'El cliente transfiere por QR y sube el comprobante.',
};

export const PAYMENT_STATUSES = ['pendiente', 'confirmado', 'rechazado'] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pendiente: 'Pago pendiente',
  confirmado: 'Pago confirmado',
  rechazado: 'Pago rechazado',
};

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
}

export function requiresPaymentProof(method: PaymentMethod): boolean {
  return method === 'qr';
}

export function requiresCashAmount(method: PaymentMethod): boolean {
  return method === 'efectivo';
}

export interface CashPaymentValidation {
  ok: boolean;
  change: number;
  error: string | null;
}

/**
 * Valida el pago en efectivo y calcula el cambio.
 * El cliente debe indicar con cuánto billete pagará (monto >= total).
 */
export function validateCashPayment(total: number, cashReceived: number | null | undefined): CashPaymentValidation {
  if (cashReceived === null || cashReceived === undefined || Number.isNaN(cashReceived)) {
    return { ok: false, change: 0, error: 'Indica con cuánto efectivo pagará el cliente.' };
  }

  if (cashReceived < 0) {
    return { ok: false, change: 0, error: 'El efectivo recibido no puede ser negativo.' };
  }

  if (cashReceived < total) {
    return {
      ok: false,
      change: 0,
      error: `El efectivo recibido (${cashReceived}) es menor al total del pedido (${total}).`,
    };
  }

  return { ok: true, change: calculateChange(total, cashReceived), error: null };
}

export function calculateChange(total: number, cashReceived: number): number {
  return roundMoney(Math.max(0, cashReceived - total));
}
