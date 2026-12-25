import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SessionStore, SessionTokens } from './session.store';

const tokens: SessionTokens = {
  accessToken: 'acceso-1',
  refreshToken: 'renovacion-1',
  user: { id: 'u-1', email: 'ana@ejemplo.com', fullName: 'Ana Gómez' },
};

function freshStore(): SessionStore {
  TestBed.resetTestingModule();
  return TestBed.inject(SessionStore);
}

describe('SessionStore', () => {
  beforeEach(() => localStorage.clear());

  it('empieza sin sesión', () => {
    const store = freshStore();
    expect(store.signedIn()).toBe(false);
    expect(store.accessToken()).toBeNull();
  });

  it('guarda solo el token de renovación y el usuario, nunca el de acceso', () => {
    const store = freshStore();
    store.set(tokens);
    expect(store.accessToken()).toBe('acceso-1');
    expect(store.signedIn()).toBe(true);

    const saved = localStorage.getItem('vendix.session') ?? '';
    expect(saved).toContain('renovacion-1');
    expect(saved).not.toContain('acceso-1');
  });

  it('al recargar recupera la sesión, pero sin token de acceso', () => {
    freshStore().set(tokens);
    const store = freshStore();
    expect(store.signedIn()).toBe(true);
    expect(store.refreshToken()).toBe('renovacion-1');
    expect(store.accessToken()).toBeNull();
    expect(store.user()?.fullName).toBe('Ana Gómez');
  });

  it('recuerda el negocio elegido', () => {
    const store = freshStore();
    store.set(tokens);
    store.selectBusiness('b-1');
    expect(freshStore().businessId()).toBe('b-1');
  });

  it('cerrar la sesión borra todo, también del navegador', () => {
    const store = freshStore();
    store.set(tokens);
    store.selectBusiness('b-1');
    store.clear();
    expect(store.signedIn()).toBe(false);
    expect(store.businessId()).toBeNull();
    expect(localStorage.getItem('vendix.session')).toBeNull();
    expect(localStorage.getItem('vendix.business')).toBeNull();
  });

  it('descarta datos guardados que estén dañados', () => {
    localStorage.setItem('vendix.session', '{no es json');
    const store = freshStore();
    expect(store.signedIn()).toBe(false);
    expect(localStorage.getItem('vendix.session')).toBeNull();

    localStorage.setItem('vendix.session', JSON.stringify({ refreshToken: 5 }));
    expect(freshStore().signedIn()).toBe(false);
  });
});
