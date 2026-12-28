import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { InvitationApi } from './invitation.api';

describe('InvitationApi', () => {
  let api: InvitationApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(InvitationApi);
    backend = TestBed.inject(HttpTestingController);
  });

  it('la vista previa manda el token como parámetro', () => {
    api.preview('tok-123').subscribe();
    const req = backend.expectOne((r) => r.url === '/api/invitations/preview');
    expect(req.request.params.get('token')).toBe('tok-123');
    req.flush({});
  });

  it('aceptar envía el token en el cuerpo', () => {
    api.accept('tok-123').subscribe();
    const req = backend.expectOne('/api/invitations/accept');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ token: 'tok-123' });
    req.flush({ businessId: 'b1' });
  });

  it('recuerda la invitación pendiente solo mientras dura la pestaña', () => {
    expect(api.pending()).toBeNull();
    api.remember('tok-123');
    expect(api.pending()).toBe('tok-123');
    api.forget();
    expect(api.pending()).toBeNull();
  });
});
