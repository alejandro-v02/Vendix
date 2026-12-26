import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BusinessApi } from './business.api';

describe('BusinessApi', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    return { api: TestBed.inject(BusinessApi), backend: TestBed.inject(HttpTestingController) };
  }

  it('lista los negocios de la sesión', () => {
    const { api, backend } = setup();
    let result: unknown;
    api.list().subscribe((r) => (result = r));
    const req = backend.expectOne('/api/businesses');
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 'b-1', name: 'Tienda', role: 'OWNER' }]);
    expect(result).toEqual([{ id: 'b-1', name: 'Tienda', role: 'OWNER' }]);
  });

  it('crea un negocio solo con el nombre', () => {
    const { api, backend } = setup();
    api.create('Tienda La Esquina').subscribe();
    const req = backend.expectOne('/api/businesses');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Tienda La Esquina' });
    req.flush({});
  });

  it('pide el negocio activo con su lista de permisos', () => {
    const { api, backend } = setup();
    let result: unknown;
    api.current().subscribe((r) => (result = r));
    backend.expectOne('/api/businesses/current').flush({ id: 'b-1', role: 'MANAGER', permissions: ['sales.charge'] });
    expect(result).toMatchObject({ role: 'MANAGER', permissions: ['sales.charge'] });
  });
});
