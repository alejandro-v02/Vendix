import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, type ActivatedRouteSnapshot, type RouterStateSnapshot } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { authGuard, guestGuard } from './auth.guard';
import { SessionStore } from './session.store';

describe('guards de sesión', () => {
  const run = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('sin sesión el panel manda a /acceso', () => {
    const result = run(authGuard) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/acceso');
  });

  it('con sesión el panel se abre', () => {
    TestBed.inject(SessionStore).set({ accessToken: 'a', refreshToken: 'r', user: { id: '1', email: 'a@b.co', fullName: 'Ana' } });
    expect(run(authGuard)).toBe(true);
  });

  it('en modo demostración el panel se abre sin cuenta', () => {
    TestBed.inject(SessionStore).enterDemo();
    expect(run(authGuard)).toBe(true);
  });

  it('quien ya entró no vuelve a /acceso', () => {
    TestBed.inject(SessionStore).enterDemo();
    expect(TestBed.inject(Router).serializeUrl(run(guestGuard) as UrlTree)).toBe('/inicio');
  });

  it('quien no ha entrado sí ve /acceso', () => {
    expect(run(guestGuard)).toBe(true);
  });

  it('cerrar la sesión también termina el modo demostración', () => {
    const session = TestBed.inject(SessionStore);
    session.enterDemo();
    session.clear();
    expect(session.canEnter()).toBe(false);
    expect(localStorage.getItem('vendix.demo')).toBeNull();
  });
});
