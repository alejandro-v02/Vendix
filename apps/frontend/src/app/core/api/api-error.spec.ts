import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiError, apiErrorInterceptor } from './api-error';

describe('apiErrorInterceptor', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()],
    });
    return { http: TestBed.inject(HttpClient), backend: TestBed.inject(HttpTestingController) };
  }

  function failWith(init: { status: number; body?: unknown }): ApiError {
    const { http, backend } = setup();
    let caught!: ApiError;
    http.get('/api/x').subscribe({ error: (e) => (caught = e) });
    backend.expectOne('/api/x').flush(init.body ?? null, { status: init.status, statusText: 'x' });
    return caught;
  }

  it('sin conexión explica qué hacer', () => {
    const { http, backend } = setup();
    let caught!: ApiError;
    http.get('/api/x').subscribe({ error: (e) => (caught = e) });
    backend.expectOne('/api/x').error(new ProgressEvent('error'));
    expect(caught).toBeInstanceOf(ApiError);
    expect(caught.status).toBe(0);
    expect(caught.message).toContain('No hay conexión');
  });

  it('conserva los mensajes de validación de la API', () => {
    const error = failWith({ status: 400, body: { statusCode: 400, message: ['email inválido', 'clave muy corta'] } });
    expect(error.message).toBe('email inválido');
    expect(error.details).toEqual(['email inválido', 'clave muy corta']);
  });

  it('en errores del servidor no muestra detalles internos', () => {
    const error = failWith({ status: 500, body: { message: 'clave de la base: secreta' } });
    expect(error.message).not.toContain('secreta');
    expect(error.message).toContain('de nuestro lado');
  });
});
