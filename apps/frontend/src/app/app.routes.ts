import { Routes } from '@angular/router';
import { Shell } from './layouts/shell/shell';

/** Páginas que viven dentro del layout principal (menú y barra superior). */
export const pages: Routes = [
  {
    path: 'inicio',
    title: 'Inicio',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'inventario',
    title: 'Inventario',
    loadComponent: () => import('./features/inventory/inventory').then((m) => m.Inventory),
  },
  {
    path: 'ventas',
    title: 'Punto de venta',
    loadComponent: () => import('./features/sales/sales').then((m) => m.Sales),
  },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: '', component: Shell, children: pages },
];
