export const USER_ROLES = ['cliente', 'comercio', 'repartidor', 'admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  cliente: 'Cliente',
  comercio: 'Comercio',
  repartidor: 'Repartidor',
  admin: 'Administrador',
};

/** Roles que pueden registrarse libremente desde la app móvil. */
export const SELF_SIGNUP_ROLES = ['cliente', 'repartidor'] as const satisfies readonly UserRole[];

export type SelfSignupRole = (typeof SELF_SIGNUP_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

export function isSelfSignupRole(value: unknown): value is SelfSignupRole {
  return typeof value === 'string' && (SELF_SIGNUP_ROLES as readonly string[]).includes(value);
}
