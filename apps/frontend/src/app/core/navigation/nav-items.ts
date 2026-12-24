import { IconName } from '../../shared/icon/icon';
import type { Permission } from '../access/access';

export interface NavItem {
  label: string;
  path: string;
  icon: IconName;
  /** Permiso necesario para abrir el módulo; sin él, es para todos. */
  permission?: Permission;
}

/** Destinos del menú principal. Se amplía a medida que se construyen los módulos. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Inicio', path: '/inicio', icon: 'home' },
  { label: 'Inventario', path: '/inventario', icon: 'box', permission: 'inventory.view' },
  { label: 'Punto de venta', path: '/ventas', icon: 'cart', permission: 'sales.charge' },
  { label: 'Compras', path: '/compras', icon: 'truck', permission: 'purchases.manage' },
  { label: 'Clientes', path: '/clientes', icon: 'users', permission: 'customers.manage' },
  { label: 'Gastos', path: '/gastos', icon: 'wallet', permission: 'expenses.manage' },
  { label: 'Reportes', path: '/reportes', icon: 'chart', permission: 'reports.view' },
  { label: 'Catálogo', path: '/catalogo', icon: 'store', permission: 'catalog.manage' },
  { label: 'Usuarios', path: '/usuarios', icon: 'shield', permission: 'team.manage' },
  { label: 'Planes', path: '/planes', icon: 'star', permission: 'billing.manage' },
  { label: 'Configuración', path: '/configuracion', icon: 'gear', permission: 'business.settings' },
];
