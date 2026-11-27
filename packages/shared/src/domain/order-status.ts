import type { UserRole } from './user-role';

/**
 * Ciclo de vida estricto de un pedido:
 * pendiente -> aceptado -> listo_para_recoger -> en_camino -> entregado
 * (cualquier estado no final puede pasar a cancelado).
 */
export const ORDER_STATUSES = [
  'pendiente',
  'aceptado',
  'listo_para_recoger',
  'en_camino',
  'entregado',
  'cancelado',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  aceptado: 'Aceptado',
  listo_para_recoger: 'Listo para recoger',
  en_camino: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export const ORDER_STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  pendiente: 'El cliente creó el pedido y espera confirmación del local.',
  aceptado: 'El comercio aceptó el pedido y comienza a prepararlo.',
  listo_para_recoger: 'El pedido está empacado; se notifica a repartidores cercanos.',
  en_camino: 'Un repartidor aceptó y recogió el pedido y va hacia el cliente.',
  entregado: 'Pedido finalizado con éxito.',
  cancelado: 'Pedido anulado (requiere motivo).',
};

export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pendiente: ['aceptado', 'cancelado'],
  aceptado: ['listo_para_recoger', 'cancelado'],
  listo_para_recoger: ['en_camino', 'cancelado'],
  en_camino: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: [],
};

export const FINAL_ORDER_STATUSES = ['entregado', 'cancelado'] as const satisfies readonly OrderStatus[];

/** Estados en los que un repartidor puede ver el pedido sin tenerlo asignado. */
export const DRIVER_OFFERED_STATUS: OrderStatus = 'listo_para_recoger';

/** Estados que cuentan como pedido activo (aún en curso). */
export const ACTIVE_ORDER_STATUSES = ORDER_STATUSES.filter(
  (status) => !(FINAL_ORDER_STATUSES as readonly string[]).includes(status),
) as readonly OrderStatus[];

/** Motivos de cancelación sugeridos en la interfaz. */
export const CANCELLATION_REASONS = [
  'El comercio no puede preparar el pedido',
  'No hay repartidores disponibles',
  'El cliente no está en la dirección indicada',
  'Dirección incorrecta o fuera de cobertura',
  'Demora excesiva',
  'Otro motivo',
] as const;

export type OrderStatusTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger';

export const ORDER_STATUS_TONE: Record<OrderStatus, OrderStatusTone> = {
  pendiente: 'warning',
  aceptado: 'info',
  listo_para_recoger: 'info',
  en_camino: 'info',
  entregado: 'success',
  cancelado: 'danger',
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return ALLOWED_TRANSITIONS[from];
}

export function isFinalStatus(status: OrderStatus): boolean {
  return (FINAL_ORDER_STATUSES as readonly string[]).includes(status);
}

export function isActiveStatus(status: OrderStatus): boolean {
  return !isFinalStatus(status);
}

/** Qué roles pueden cancelar el pedido en cada estado (el admin siempre puede). */
export const CANCELLABLE_STATUSES_BY_ROLE: Record<UserRole, readonly OrderStatus[]> = {
  cliente: ['pendiente', 'aceptado'],
  comercio: ['pendiente', 'aceptado', 'listo_para_recoger'],
  repartidor: ['en_camino'],
  admin: ['pendiente', 'aceptado', 'listo_para_recoger', 'en_camino'],
};

export function canRoleCancel(role: UserRole, status: OrderStatus): boolean {
  return CANCELLABLE_STATUSES_BY_ROLE[role].includes(status);
}

export interface OrderStatusStep {
  status: OrderStatus;
  label: string;
  reached: boolean;
  current: boolean;
}

/** Pasos completados del timeline (cancelado se muestra aparte). */
export function buildOrderTimeline(status: OrderStatus): OrderStatusStep[] {
  const flow: readonly OrderStatus[] = ['pendiente', 'aceptado', 'listo_para_recoger', 'en_camino', 'entregado'];
  const currentIndex = flow.indexOf(status);
  return flow.map((step, index) => ({
    status: step,
    label: ORDER_STATUS_LABELS[step],
    reached: currentIndex >= index,
    current: step === status,
  }));
}
