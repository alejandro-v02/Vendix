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
];
