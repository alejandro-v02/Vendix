import { Routes } from '@angular/router';
import { authGuard, guestGuard, workspaceGuard } from './core/auth/auth.guard';
import { moduleGuard } from './core/access/module.guard';
import { Shell } from './layouts/shell/shell';

/** Páginas que viven dentro del layout principal (menú y barra superior). */
const modules: Routes = [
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
  {
    path: 'compras',
    title: 'Compras',
    loadComponent: () => import('./features/purchases/purchases').then((m) => m.Purchases),
  },
  {
    path: 'clientes',
    title: 'Clientes',
    loadComponent: () => import('./features/customers/customers').then((m) => m.Customers),
  },
  {
    path: 'gastos',
    title: 'Gastos',
    loadComponent: () => import('./features/expenses/expenses').then((m) => m.Expenses),
  },
  {
    path: 'reportes',
    title: 'Reportes',
    loadComponent: () => import('./features/reports/reports').then((m) => m.Reports),
  },
  {
    path: 'catalogo',
    title: 'Catálogo',
    loadComponent: () => import('./features/catalog/catalog').then((m) => m.Catalog),
  },
  {
    path: 'usuarios',
    title: 'Usuarios',
    loadComponent: () => import('./features/team/team').then((m) => m.Team),
  },
  {
    path: 'planes',
    title: 'Planes',
    loadComponent: () => import('./features/plans/plans').then((m) => m.Plans),
  },
  {
    path: 'configuracion',
    title: 'Configuración',
    loadComponent: () => import('./features/settings/settings').then((m) => m.Settings),
  },
  {
    path: 'guia',
    title: 'Guía de componentes',
    loadComponent: () => import('./features/guia/guia').then((m) => m.Guia),
  },
];

/** Cada módulo pasa por `moduleGuard`: el rol decide cuáles puede abrir. */
export const pages: Routes = modules.map((page) => ({ ...page, canActivate: [moduleGuard] }));

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'acceso', title: 'Iniciar sesión', canActivate: [guestGuard], loadComponent: () => import('./features/login/login').then((m) => m.Login) },
  { path: 'restablecer', title: 'Nueva contraseña', loadComponent: () => import('./features/reset-password/reset-password').then((m) => m.ResetPassword) },
  { path: 'verificar', title: 'Confirmar correo', loadComponent: () => import('./features/verify-email/verify-email').then((m) => m.VerifyEmail) },
  { path: 'invitacion', title: 'Invitación', loadComponent: () => import('./features/invitation/invitation').then((m) => m.Invitation) },
  { path: '', component: Shell, canActivate: [authGuard, workspaceGuard], children: pages },
];
