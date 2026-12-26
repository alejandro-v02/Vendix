/**
 * Roles y permisos del panel. Reflejan la tabla de docs/ROLES.md y `modules/businesses/permissions.ts`
 * del backend, que es quien decide de verdad: aquí solo sirven para mostrar u ocultar.
 */
export type Role = 'OWNER' | 'ADMIN' | 'MANAGER' | 'EMPLOYEE';

export type Permission =
  | 'sales.charge'
  | 'sales.void'
  | 'inventory.view'
  | 'inventory.manage'
  | 'costs.view'
  | 'customers.manage'
  | 'purchases.manage'
  | 'expenses.manage'
  | 'reports.view'
  | 'catalog.manage'
  | 'team.manage'
  | 'business.settings'
  | 'billing.manage'
  | 'business.delete';

export const ROLES: readonly Role[] = ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'];

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  OWNER: 'Dueño',
  ADMIN: 'Administrador',
  MANAGER: 'Gerente',
  EMPLOYEE: 'Empleado',
};

const EMPLOYEE: readonly Permission[] = ['sales.charge', 'inventory.view', 'customers.manage'];
const MANAGER: readonly Permission[] = [
  ...EMPLOYEE, 'sales.void', 'inventory.manage', 'costs.view', 'purchases.manage', 'expenses.manage', 'reports.view', 'catalog.manage',
];
const ADMIN: readonly Permission[] = [...MANAGER, 'team.manage', 'business.settings'];
const OWNER: readonly Permission[] = [...ADMIN, 'billing.manage', 'business.delete'];

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = { OWNER, ADMIN, MANAGER, EMPLOYEE };

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Mayor número, más autoridad. */
const RANK: Readonly<Record<Role, number>> = { EMPLOYEE: 1, MANAGER: 2, ADMIN: 3, OWNER: 4 };

/** Roles que se pueden dar a un miembro: el dueño es único y no se asigna. */
export const ASSIGNABLE_ROLES: readonly Role[] = ['ADMIN', 'MANAGER', 'EMPLOYEE'];

/** Igual que en el backend: decide qué botones mostrar; la API vuelve a validar siempre. */
export function canAssignRole(actor: Role, current: Role, next: Role): boolean {
  if (!can(actor, 'team.manage')) return false;
  if (current === 'OWNER' || next === 'OWNER') return false;
  return RANK[next] <= RANK[actor] && RANK[current] < RANK[actor];
}
