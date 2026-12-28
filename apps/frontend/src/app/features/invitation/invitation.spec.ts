import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { apiErrorInterceptor } from '../../core/api/api-error';
import { InvitationApi } from '../../core/auth/invitation.api';
import { SessionStore } from '../../core/auth/session.store';
import { Invitation } from './invitation';

const tick = () => new Promise((r) => setTimeout(r));
const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789';
const PREVIEW = { email: 'ana@ejemplo.com', role: 'MANAGER', businessName: 'Tienda La Esquina', inviterName: 'Carlos Dueño' };

describe('Invitation', () => {
  let fixture: ComponentFixture<Invitation>;
  let backend: HttpTestingController;
  let navigated: unknown[];
  const el = () => fixture.nativeElement as HTMLElement;

  async function open(query: Record<string, string>, email?: string) {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: (k: string) => query[k] ?? null } } } },
      ],
    });
    navigated = [];
    const router = TestBed.inject(Router);
    router.navigateByUrl = (async (url: string) => { navigated.push(url); return true; }) as never;
    router.navigate = (async (...args: unknown[]) => { navigated.push(args); return true; }) as never;
    if (email) TestBed.inject(SessionStore).set({ accessToken: 'a', refreshToken: 'r', user: { id: '1', email, fullName: 'Ana' } });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Invitation);
    fixture.detectChanges();
  }
  const flushPreview = async () => {
    backend.expectOne((r) => r.url === '/api/invitations/preview').flush(PREVIEW);
    await tick();
    fixture.detectChanges();
  };

  beforeEach(() => sessionStorage.clear());

  it('muestra quién invitó, a qué negocio y con qué rol', async () => {
    await open({ token: TOKEN });
    await flushPreview();
    expect(el().textContent).toContain('Carlos Dueño te invitó');
    expect(el().textContent).toContain('Tienda La Esquina');
    expect(el().textContent).toContain('Gerente');
  });

  it('sin sesión recuerda la invitación y sigue en el acceso', async () => {
    await open({ token: TOKEN });
    await flushPreview();
    el().querySelector<HTMLButtonElement>('.main')!.click();
    expect(TestBed.inject(InvitationApi).pending()).toBe(TOKEN);
    expect(navigated.at(-1)).toEqual([['/acceso'], { queryParams: { modo: 'registro' } }]);
  });

  it('con la cuenta correcta la acepta, elige el negocio y entra', async () => {
    await open({ token: TOKEN }, 'ANA@ejemplo.com');
    await flushPreview();
    el().querySelector<HTMLButtonElement>('.main')!.click();
    backend.expectOne('/api/invitations/accept').flush({ businessId: 'b1' });
    await tick();
    backend.expectOne('/api/businesses/current').flush({ id: 'b1', name: 'Tienda', slug: 't', currency: 'COP', timezone: 'America/Bogota', role: 'MANAGER', permissions: [] });
    await tick();
    await tick();
    expect(TestBed.inject(SessionStore).businessId()).toBe('b1');
    expect(navigated).toContain('/inicio');
  });

  it('con otra cuenta avisa y ofrece cambiar de cuenta, sin aceptar nada', async () => {
    await open({ token: TOKEN }, 'otra@ejemplo.com');
    await flushPreview();
    expect(el().textContent).toContain('otra@ejemplo.com');
    expect(el().textContent).toContain('ana@ejemplo.com');
    backend.expectNone('/api/invitations/accept');
    expect(el().textContent).toContain('Cambiar de cuenta');
  });

  it('una invitación vencida muestra el mensaje de la API', async () => {
    await open({ token: TOKEN });
    backend.expectOne((r) => r.url === '/api/invitations/preview').flush({ message: 'La invitación no es válida o ya venció.' }, { status: 400, statusText: 'x' });
    await tick();
    fixture.detectChanges();
    expect(el().textContent).toContain('no disponible');
    expect(el().textContent).toContain('ya venció');
  });

  it('sin token no llama a la API', async () => {
    await open({});
    backend.expectNone((r) => r.url === '/api/invitations/preview');
    await tick();
    fixture.detectChanges();
    expect(el().textContent).toContain('incompleto');
  });
});
