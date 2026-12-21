import { IconName } from '../../shared/icon/icon';

export interface NavItem {
  label: string;
  path: string;
  icon: IconName;
}

/** Destinos del menú principal. Se amplía a medida que se construyen los módulos. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Inicio', path: '/inicio', icon: 'home' },
  { label: 'Inventario', path: '/inventario', icon: 'box' },
  { label: 'Punto de venta', path: '/ventas', icon: 'cart' },
  { label: 'Compras', path: '/compras', icon: 'truck' },
  { label: 'Clientes', path: '/clientes', icon: 'users' },
  { label: 'Gastos', path: '/gastos', icon: 'wallet' },
  { label: 'Reportes', path: '/reportes', icon: 'chart' },
  { label: 'Catálogo', path: '/catalogo', icon: 'store' },
  { label: 'Usuarios', path: '/usuarios', icon: 'shield' },
  { label: 'Planes', path: '/planes', icon: 'star' },
  { label: 'Configuración', path: '/configuracion', icon: 'gear' },
];
