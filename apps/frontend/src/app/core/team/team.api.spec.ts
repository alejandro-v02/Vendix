import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TeamApi } from './team.api';

describe('TeamApi', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    return { api: TestBed.inject(TeamApi), backend: TestBed.inject(HttpTestingController) };
  }

  it('lista, agrega, cambia de rol y quita en las rutas del negocio activo', () => {
    const { api, backend } = setup();
    api.list().subscribe();
    expect(backend.expectOne('/api/businesses/current/members').request.method).toBe('GET');

    api.add('ana@ejemplo.com', 'MANAGER').subscribe();
    const add = backend.expectOne('/api/businesses/current/members');
    expect(add.request.method).toBe('POST');
    expect(add.request.body).toEqual({ email: 'ana@ejemplo.com', role: 'MANAGER' });

    api.invitations().subscribe();
    expect(backend.expectOne('/api/businesses/current/members/invitations').request.method).toBe('GET');
    api.cancelInvitation('i1').subscribe();
    const cancel = backend.expectOne('/api/businesses/current/members/invitations/i1');
    expect(cancel.request.method).toBe('DELETE');

    api.changeRole('m1', 'EMPLOYEE').subscribe();
    const patch = backend.expectOne('/api/businesses/current/members/m1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ role: 'EMPLOYEE' });

    api.remove('m1').subscribe();
    expect(backend.expectOne('/api/businesses/current/members/m1').request.method).toBe('DELETE');
  });
});
