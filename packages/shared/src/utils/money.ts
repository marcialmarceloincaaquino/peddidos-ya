export interface MoneyFormatOptions {
  locale?: string;
  currency?: string;
  maximumFractionDigits?: number;
  minimumFractionDigits?: number;
}

/** Redondeo monetario seguro (evita 0.1 + 0.2 = 0.30000000000000004). */
export function roundMoney(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatMoney(amount: number, options: MoneyFormatOptions = {}): string {
  const {
    locale = 'es-BO',
    currency = 'BOB',
    maximumFractionDigits = 2,
    minimumFractionDigits = 0,
  } = options;

  if (!Number.isFinite(amount)) return '—';

  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits,
    minimumFractionDigits,
  }).format(amount);

  // Intl usa "Bs" para BOB; el comercio local usa la abreviatura "Bs.".
  if (currency === 'BOB') return `Bs. ${formatted}`;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits,
    minimumFractionDigits,
  }).format(amount);
}

/** Convierte "45.000", "45000" o "45,5" en número. Devuelve null si es inválido. */
export function parseMoneyInput(input: string): number | null {
  const cleaned = input.trim().replace(/\s/g, '').replace(/[^\d.,-]/g, '');
  if (!cleaned) return null;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;

  if (lastComma > lastDot) {
    // Formato latino: 1.234,56 -> 1234.56
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    // Formato anglosajón: 1,234.56 -> 1234.56
    normalized = cleaned.replace(/,/g, '');
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function sumMoney(values: readonly number[]): number {
  return roundMoney(values.reduce((total, value) => total + value, 0));
}
