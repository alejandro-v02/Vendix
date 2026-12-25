import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionExpiredError } from './auth.api';
import { authInterceptor } from './auth.interceptor';
import { SessionStore, SessionTokens } from './session.store';

const user = { id: 'u-1', email: 'ana@ejemplo.com', fullName: 'Ana Gómez' };
const session = (n: number): SessionTokens => ({ accessToken: `acceso-${n}`, refreshToken: `renovacion-${n}`, user });

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let store: SessionStore;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(SessionStore);
    navigate = vi.fn().mockResolvedValue(true);
    TestBed.inject(Router).navigateByUrl = navigate as never;
  });

  const unauthorized = { status: 401, statusText: 'Unauthorized' };

  it('sin sesión no agrega nada', () => {
    http.get('/api/x').subscribe();
    const req = backend.expectOne('/api/x');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.headers.has('X-Business-Id')).toBe(false);
    req.flush({});
  });

  it('con sesión agrega el token de acceso y el negocio activo', () => {
    store.set(session(1));
    store.selectBusiness('b-1');
    http.get('/api/x').subscribe();
    const req = backend.expectOne('/api/x');
    expect(req.request.headers.get('Authorization')).toBe('Bearer acceso-1');
    expect(req.request.headers.get('X-Business-Id')).toBe('b-1');
    req.flush({});
  });

  it('no manda el token a direcciones que no son de la API', () => {
    store.set(session(1));
    http.get('https://otro-sitio.com/datos').subscribe();
    expect(backend.expectOne('https://otro-sitio.com/datos').request.headers.has('Authorization')).toBe(false);
  });

  it('ante un 401 renueva la sesión y repite la petición con el token nuevo', () => {
    store.set(session(1));
    let result: unknown;
    http.get('/api/x').subscribe((r) => (result = r));

    backend.expectOne('/api/x').flush({}, unauthorized);
    const refresh = backend.expectOne('/api/auth/refresh');
    expect(refresh.request.body).toEqual({ refreshToken: 'renovacion-1' });
    expect(refresh.request.headers.has('Authorization')).toBe(false);
    refresh.flush(session(2));

    const retry = backend.expectOne('/api/x');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer acceso-2');
    retry.flush({ ok: true });

    expect(result).toEqual({ ok: true });
    expect(store.refreshToken()).toBe('renovacion-2');
  });

  it('varias peticiones que fallan a la vez comparten una sola renovación', () => {
    store.set(session(1));
    http.get('/api/a').subscribe();
    http.get('/api/b').subscribe();

    backend.expectOne('/api/a').flush({}, unauthorized);
    backend.expectOne('/api/b').flush({}, unauthorized);
    const refreshes = backend.match('/api/auth/refresh');
    expect(refreshes).toHaveLength(1);
    refreshes[0].flush(session(2));

    for (const url of ['/api/a', '/api/b']) {
      const retry = backend.expectOne(url);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer acceso-2');
      retry.flush({});
    }
  });

  it('si el reintento también da 401, no entra en un ciclo', () => {
    store.set(session(1));
    let error: unknown;
    http.get('/api/x').subscribe({ error: (e) => (error = e) });

    backend.expectOne('/api/x').flush({}, unauthorized);
    backend.expectOne('/api/auth/refresh').flush(session(2));
    backend.expectOne('/api/x').flush({}, unauthorized);

    backend.verify();
    expect((error as { status: number }).status).toBe(401);
  });

  it('si la renovación es rechazada, cierra la sesión y manda a iniciar sesión', () => {
    store.set(session(1));
    let error: unknown;
    http.get('/api/x').subscribe({ error: (e) => (error = e) });

    backend.expectOne('/api/x').flush({}, unauthorized);
    backend.expectOne('/api/auth/refresh').flush({ message: 'Sesión no válida o vencida' }, unauthorized);

    expect(error).toBeInstanceOf(SessionExpiredError);
    expect(store.signedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/acceso');
  });

  it('un corte de red al renovar no cierra la sesión', () => {
    store.set(session(1));
    let error: unknown;
    http.get('/api/x').subscribe({ error: (e) => (error = e) });

    backend.expectOne('/api/x').flush({}, unauthorized);
    backend.expectOne('/api/auth/refresh').error(new ProgressEvent('error'));

    expect(error).not.toBeInstanceOf(SessionExpiredError);
    expect(store.signedIn()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('otros errores pasan sin renovar nada', () => {
    store.set(session(1));
    const statuses: number[] = [];
    for (const status of [400, 403, 404, 500]) {
      http.get('/api/x').subscribe({ error: (e) => statuses.push(e.status) });
      backend.expectOne('/api/x').flush({}, { status, statusText: 'x' });
    }
    expect(statuses).toEqual([400, 403, 404, 500]);
    backend.expectNone('/api/auth/refresh');
  });

  it('sin sesión, un 401 se deja pasar tal cual', () => {
    let error: unknown;
    http.get('/api/x').subscribe({ error: (e) => (error = e) });
    backend.expectOne('/api/x').flush({}, unauthorized);
    expect((error as { status: number }).status).toBe(401);
    backend.expectNone('/api/auth/refresh');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('tras recargar la página renueva antes de la primera petición', () => {
    store.set(session(1));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);

    let result: unknown;
    http.get('/api/x').subscribe((r) => (result = r));

    backend.expectNone('/api/x');
    backend.expectOne('/api/auth/refresh').flush(session(2));
    const req = backend.expectOne('/api/x');
    expect(req.request.headers.get('Authorization')).toBe('Bearer acceso-2');
    req.flush({ listo: true });
    expect(result).toEqual({ listo: true });
  });
});
