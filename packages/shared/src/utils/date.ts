import { DEFAULT_LOCALE } from '../constants';

/** Zona horaria oficial de Bolivia (UTC-4, sin horario de verano). */
export const DEFAULT_TIME_ZONE = 'America/La_Paz';

export interface DateTimeFormatOptions extends Intl.DateTimeFormatOptions {
  /** Locale usado por Intl. Por defecto `es-BO`. */
  locale?: string;
}

function hasTimeZone(value: string): boolean {
  return /(?:z|[+-]\d{2}:?\d{2})$/i.test(value);
}

/**
 * Interpreta fechas de la API/base de datos como UTC.
 *
 * PostgreSQL puede devolver un `timestamptz` como `"2026-12-02T19:04:00"`
 * (sin la `Z`). `new Date()` lo interpretaría como hora local del dispositivo,
 * por eso se agrega `Z` cuando falta el offset.
 */
export function parseUtcDate(value: string | Date | null | undefined): Date | null {
  if (value == null) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  const normalized = hasTimeZone(trimmed) ? trimmed : `${trimmed}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formatea una fecha en la zona horaria de Bolivia.
 * Devuelve `"—"` si la fecha es inválida.
 */
export function formatDateTime(
  value: string | Date | null | undefined,
  options: DateTimeFormatOptions = {},
): string {
  const date = parseUtcDate(value);
  if (!date) return '—';

  const { locale = DEFAULT_LOCALE, timeZone = DEFAULT_TIME_ZONE, ...intlOptions } = options;

  return new Intl.DateTimeFormat(locale, {
    timeZone,
    ...intlOptions,
  }).format(date);
}

/** Inicio del día (00:00) en la zona horaria indicada. */
export function startOfDayInTimeZone(
  value: string | Date = new Date(),
  timeZone: string = DEFAULT_TIME_ZONE,
): Date {
  const date = parseUtcDate(value) ?? new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  const year = get('year');
  const month = get('month');
  const day = get('day');

  // Offset (en minutos) de la zona respecto a UTC en ese instante.
  const tzParts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);

  const tzGet = (type: Intl.DateTimeFormatPartTypes) =>
    Number(tzParts.find((part) => part.type === type)?.value ?? 0);

  const asUtc = Date.UTC(
    tzGet('year'),
    tzGet('month') - 1,
    tzGet('day'),
    tzGet('hour'),
    tzGet('minute'),
    tzGet('second'),
  );
  const offsetMs = asUtc - date.getTime();

  return new Date(Date.UTC(year, month - 1, day) - offsetMs);
}
