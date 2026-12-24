import { BusinessRole } from './business-membership.entity';
import {
  Permission,
  ROLE_PERMISSIONS,
  can,
  canAssignRole,
} from './permissions';

const { OWNER, ADMIN, MANAGER, EMPLOYEE } = BusinessRole;

describe('permisos por rol', () => {
  it('cada rol puede todo lo del rol inferior', () => {
    const order = [EMPLOYEE, MANAGER, ADMIN, OWNER];
    for (let i = 1; i < order.length; i++) {
      for (const permission of ROLE_PERMISSIONS[order[i - 1]]) {
        expect(can(order[i], permission)).toBe(true);
      }
    }
  });

  it('el empleado cobra, ve existencias y atiende clientes, nada más', () => {
    expect([...ROLE_PERMISSIONS[EMPLOYEE]].sort()).toEqual(
      [
        Permission.SalesCharge,
        Permission.InventoryView,
        Permission.CustomersManage,
      ].sort(),
    );
  });

  it('solo el dueño gestiona el plan y elimina el negocio', () => {
    for (const permission of [
      Permission.BillingManage,
      Permission.BusinessDelete,
    ]) {
      expect(can(OWNER, permission)).toBe(true);
      expect(can(ADMIN, permission)).toBe(false);
    }
  });

  it('el gerente opera pero no administra el equipo ni la configuración', () => {
    expect(can(MANAGER, Permission.SalesVoid)).toBe(true);
    expect(can(MANAGER, Permission.ReportsView)).toBe(true);
    expect(can(MANAGER, Permission.TeamManage)).toBe(false);
    expect(can(MANAGER, Permission.BusinessSettings)).toBe(false);
  });

  it('el empleado no ve costos, compras, gastos ni reportes', () => {
    for (const permission of [
      Permission.CostsView,
      Permission.PurchasesManage,
      Permission.ExpensesManage,
      Permission.ReportsView,
      Permission.SalesVoid,
    ]) {
      expect(can(EMPLOYEE, permission)).toBe(false);
    }
  });

  it('todo permiso lo tiene al menos el dueño', () => {
    for (const permission of Object.values(Permission)) {
      expect(can(OWNER, permission)).toBe(true);
    }
  });
});

describe('asignar roles', () => {
  it('el administrador puede nombrar gerentes y empleados', () => {
    expect(canAssignRole(ADMIN, EMPLOYEE, MANAGER)).toBe(true);
    expect(canAssignRole(ADMIN, MANAGER, EMPLOYEE)).toBe(true);
  });

  it('nadie da un rol superior al suyo, pero sí uno igual', () => {
    expect(canAssignRole(ADMIN, MANAGER, OWNER)).toBe(false);
    expect(canAssignRole(ADMIN, MANAGER, ADMIN)).toBe(true);
  });

  it('un administrador no toca a otro administrador', () => {
    expect(canAssignRole(ADMIN, ADMIN, MANAGER)).toBe(false);
  });

  it('el dueño es único e intocable', () => {
    expect(canAssignRole(OWNER, ADMIN, OWNER)).toBe(false);
    expect(canAssignRole(ADMIN, OWNER, MANAGER)).toBe(false);
    expect(canAssignRole(OWNER, OWNER, ADMIN)).toBe(false);
  });

  it('el dueño sí puede nombrar administradores', () => {
    expect(canAssignRole(OWNER, EMPLOYEE, ADMIN)).toBe(true);
    expect(canAssignRole(OWNER, ADMIN, MANAGER)).toBe(true);
  });

  it('gerentes y empleados no asignan roles', () => {
    expect(canAssignRole(MANAGER, EMPLOYEE, MANAGER)).toBe(false);
    expect(canAssignRole(EMPLOYEE, EMPLOYEE, EMPLOYEE)).toBe(false);
  });
});
