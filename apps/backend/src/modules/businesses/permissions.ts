import { BusinessRole } from './business-membership.entity';

/** Clave con la que `@RequirePermission` guarda el permiso en la ruta. */
export const REQUIRED_PERMISSION = 'vendix:required-permission';

/** Lo que una persona puede hacer dentro de un negocio. La tabla completa está en docs/ROLES.md. */
export enum Permission {
  SalesCharge = 'sales.charge',
  SalesVoid = 'sales.void',
  InventoryView = 'inventory.view',
  InventoryManage = 'inventory.manage',
  CostsView = 'costs.view',
  CustomersManage = 'customers.manage',
  PurchasesManage = 'purchases.manage',
  ExpensesManage = 'expenses.manage',
  ReportsView = 'reports.view',
  CatalogManage = 'catalog.manage',
  TeamManage = 'team.manage',
  BusinessSettings = 'business.settings',
  BillingManage = 'billing.manage',
  BusinessDelete = 'business.delete',
}

/** De menor a mayor: cada rol puede lo del anterior y algo más. */
const EMPLOYEE: readonly Permission[] = [
  Permission.SalesCharge,
  Permission.InventoryView,
  Permission.CustomersManage,
];

const MANAGER: readonly Permission[] = [
  ...EMPLOYEE,
  Permission.SalesVoid,
  Permission.InventoryManage,
  Permission.CostsView,
  Permission.PurchasesManage,
  Permission.ExpensesManage,
  Permission.ReportsView,
  Permission.CatalogManage,
];

const ADMIN: readonly Permission[] = [
  ...MANAGER,
  Permission.TeamManage,
  Permission.BusinessSettings,
];

const OWNER: readonly Permission[] = [
  ...ADMIN,
  Permission.BillingManage,
  Permission.BusinessDelete,
];

export const ROLE_PERMISSIONS: Readonly<
  Record<BusinessRole, readonly Permission[]>
> = {
  [BusinessRole.OWNER]: OWNER,
  [BusinessRole.ADMIN]: ADMIN,
  [BusinessRole.MANAGER]: MANAGER,
  [BusinessRole.EMPLOYEE]: EMPLOYEE,
};

export function can(role: BusinessRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Mayor número, más autoridad. */
const RANK: Readonly<Record<BusinessRole, number>> = {
  [BusinessRole.EMPLOYEE]: 1,
  [BusinessRole.MANAGER]: 2,
  [BusinessRole.ADMIN]: 3,
  [BusinessRole.OWNER]: 4,
};

/**
 * Si `actor` puede dejar a alguien con el rol `next`, estando hoy en el rol `current`.
 * Reglas: hace falta poder gestionar el equipo; el OWNER es único e intocable (no se le
 * cambia ni se nombra otro); y nadie da un rol superior al suyo ni toca a quien está por encima.
 */
export function canAssignRole(
  actor: BusinessRole,
  current: BusinessRole,
  next: BusinessRole,
): boolean {
  if (!can(actor, Permission.TeamManage)) return false;
  if (current === BusinessRole.OWNER || next === BusinessRole.OWNER) {
    return false;
  }
  return RANK[next] <= RANK[actor] && RANK[current] < RANK[actor];
}
