import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthApi } from './auth.api';
import { SessionStore, SessionTokens } from './session.store';

const tokens: SessionTokens = {
  accessToken: 'acceso-1',
  refreshToken: 'renovacion-1',
  user: { id: 'u-1', email: 'ana@ejemplo.com', fullName: 'Ana Gómez' },
};

describe('AuthApi', () => {
  let api: AuthApi;
  let backend: HttpTestingController;
  let store: SessionStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AuthApi);
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(SessionStore);
  });

  it('pedir el restablecimiento y elegir la contraseña nueva son llamadas públicas', () => {
    api.forgotPassword('ana@ejemplo.com').subscribe();
    const forgot = backend.expectOne('/api/auth/forgot-password');
    expect(forgot.request.body).toEqual({ email: 'ana@ejemplo.com' });
    forgot.flush({ message: 'ok' });

    api.resetPassword('tok-1234567890123456789', 'Clave-nueva-2').subscribe();
    const reset = backend.expectOne('/api/auth/reset-password');
    expect(reset.request.body).toEqual({ token: 'tok-1234567890123456789', password: 'Clave-nueva-2' });
    reset.flush(null, { status: 204, statusText: 'No Content' });
    expect(store.signedIn()).toBe(false);
  });

  it('confirmar el correo actualiza al usuario de la sesión; reenviar pide sesión', () => {
    store.set({ ...tokens, user: { ...tokens.user, emailVerified: false } });
    api.verifyEmail('tok-1234567890123456789').subscribe();
    const verify = backend.expectOne('/api/auth/verify-email');
    expect(verify.request.body).toEqual({ token: 'tok-1234567890123456789' });
    verify.flush(null, { status: 204, statusText: 'No Content' });
    expect(store.user()?.emailVerified).toBe(true);
    expect(JSON.parse(localStorage.getItem('vendix.session')!).user.emailVerified).toBe(true);

    let result: unknown;
    api.resendVerification().subscribe((r) => (result = r));
    backend.expectOne('/api/auth/resend-verification').flush({ sent: true });
    expect(result).toEqual({ sent: true });
  });

  it('iniciar sesión guarda los tokens', () => {
    api.login('ana@ejemplo.com', 'Clave-segura-1').subscribe();
    const req = backend.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ email: 'ana@ejemplo.com', password: 'Clave-segura-1' });
    req.flush(tokens);
    expect(store.signedIn()).toBe(true);
    expect(store.accessToken()).toBe('acceso-1');
  });

  it('un inicio de sesión fallido no deja sesión', () => {
    api.login('ana@ejemplo.com', 'mala').subscribe({ error: () => undefined });
    backend.expectOne('/api/auth/login').flush({ message: 'Correo o contraseña incorrectos' }, { status: 401, statusText: 'x' });
    expect(store.signedIn()).toBe(false);
  });

  it('renovar sin sesión falla sin llamar a la API', () => {
    let failed = false;
    api.renew().subscribe({ error: () => (failed = true) });
    expect(failed).toBe(true);
    backend.expectNone('/api/auth/refresh');
  });

  it('cerrar sesión borra la local primero y avisa a la API', () => {
    store.set(tokens);
    api.logout().subscribe();
    expect(store.signedIn()).toBe(false);
    const req = backend.expectOne('/api/auth/logout');
    expect(req.request.body).toEqual({ refreshToken: 'renovacion-1' });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('cerrar sesión funciona aunque la API no responda', () => {
    store.set(tokens);
    api.logout().subscribe({ error: () => undefined });
    backend.expectOne('/api/auth/logout').error(new ProgressEvent('error'));
    expect(store.signedIn()).toBe(false);
  });

  it('cerrar sesión sin sesión no llama a nadie', () => {
    let done = false;
    api.logout().subscribe({ complete: () => (done = true) });
    expect(done).toBe(true);
    backend.expectNone('/api/auth/logout');
  });

  it('cerrar todas las sesiones usa el token de acceso y borra la local', () => {
    store.set(tokens);
    api.logoutAll().subscribe();
    const req = backend.expectOne('/api/auth/logout-all');
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(store.signedIn()).toBe(false);
  });
});
