import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { NAV_ITEMS } from '../navigation/nav-items';
import { ROLES, ROLE_PERMISSIONS, can, canAssignRole } from './access';
import { Access } from './access.service';
import { SessionStore } from '../auth/session.store';
import { moduleGuard } from './module.guard';

@Component({ template: '' })
class Dummy {}

describe('permisos por rol', () => {
  it('cada rol incluye lo del inferior', () => {
    for (let i = ROLES.length - 1; i > 0; i--) {
      for (const permission of ROLE_PERMISSIONS[ROLES[i]]) expect(can(ROLES[i - 1], permission)).toBe(true);
    }
  });

  it('el empleado solo cobra, ve existencias y atiende clientes', () => {
    expect([...ROLE_PERMISSIONS.EMPLOYEE].sort()).toEqual(['customers.manage', 'inventory.view', 'sales.charge']);
  });

  it('solo el dueño gestiona el plan y elimina el negocio', () => {
    expect(can('OWNER', 'billing.manage')).toBe(true);
    expect(can('ADMIN', 'billing.manage')).toBe(false);
    expect(can('ADMIN', 'business.delete')).toBe(false);
  });
});

describe('Access', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('vendix.demo', '1');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          ...NAV_ITEMS.map((i) => ({ path: i.path.slice(1), component: Dummy, canActivate: [moduleGuard] })),
        ]),
      ],
    });
  });

  it('el dueño ve todo el menú', () => {
    expect(TestBed.inject(Access).items()).toHaveLength(NAV_ITEMS.length);
  });

  it('el empleado ve inicio, inventario, punto de venta y clientes', () => {
    const access = TestBed.inject(Access);
    access.setRole('EMPLOYEE');
    expect(access.items().map((i) => i.path)).toEqual(['/inicio', '/inventario', '/ventas', '/clientes']);
  });

  it('el gerente opera pero no ve usuarios, planes ni configuración', () => {
    const access = TestBed.inject(Access);
    access.setRole('MANAGER');
    const paths = access.items().map((i) => i.path);
    expect(paths).toContain('/reportes');
    expect(paths).not.toContain('/usuarios');
    expect(paths).not.toContain('/planes');
    expect(paths).not.toContain('/configuracion');
  });

  it('recuerda el rol elegido y descarta valores raros', () => {
    TestBed.inject(Access).setRole('ADMIN');
    expect(localStorage.getItem('vendix.role')).toBe('ADMIN');

    TestBed.resetTestingModule();
    localStorage.setItem('vendix.role', 'SUPERUSUARIO');
    expect(TestBed.inject(Access).role()).toBe('OWNER');
  });

  it('un módulo prohibido redirige al inicio, aunque se escriba la dirección', async () => {
    const access = TestBed.inject(Access);
    access.setRole('EMPLOYEE');
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/reportes');
    expect(router.url).toBe('/inicio');
    await router.navigateByUrl('/ventas');
    expect(router.url).toBe('/ventas');
  });

  it('al cambiar de rol en una pantalla prohibida vuelve al inicio', async () => {
    const access = TestBed.inject(Access);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/reportes');
    expect(router.url).toBe('/reportes');
    access.setRole('EMPLOYEE');
    await new Promise((r) => setTimeout(r, 0));
    expect(router.url).toBe('/inicio');
  });

  it('con una cuenta real el selector de prueba no cambia el rol', () => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const access = TestBed.inject(Access);
    expect(TestBed.inject(SessionStore).demo()).toBe(false);
    access.useBusinessRole('EMPLOYEE');
    access.setRole('OWNER');
    expect(access.role()).toBe('EMPLOYEE');
    expect(access.canSwitchRole()).toBe(false);
  });

  it('al cerrar sesión el rol vuelve al de partida', () => {
    const access = TestBed.inject(Access);
    access.useBusinessRole('MANAGER');
    access.reset();
    expect(access.role()).toBe('OWNER');
  });
});

describe('canAssignRole', () => {
  it('el dueño reparte cualquier rol salvo el suyo', () => {
    expect(canAssignRole('OWNER', 'EMPLOYEE', 'ADMIN')).toBe(true);
    expect(canAssignRole('OWNER', 'ADMIN', 'OWNER')).toBe(false);
  });

  it('el administrador no toca al dueño ni a otro administrador', () => {
    expect(canAssignRole('ADMIN', 'OWNER', 'EMPLOYEE')).toBe(false);
    expect(canAssignRole('ADMIN', 'ADMIN', 'EMPLOYEE')).toBe(false);
    expect(canAssignRole('ADMIN', 'MANAGER', 'ADMIN')).toBe(true);
  });

  it('gerente y empleado no gestionan el equipo', () => {
    expect(canAssignRole('MANAGER', 'EMPLOYEE', 'EMPLOYEE')).toBe(false);
    expect(canAssignRole('EMPLOYEE', 'EMPLOYEE', 'EMPLOYEE')).toBe(false);
  });
});
