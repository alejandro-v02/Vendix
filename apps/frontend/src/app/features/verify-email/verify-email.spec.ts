import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { apiErrorInterceptor } from '../../core/api/api-error';
import { SessionStore } from '../../core/auth/session.store';
import { VerifyEmail } from './verify-email';

const tick = () => new Promise((r) => setTimeout(r));
const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789';

describe('VerifyEmail', () => {
  let fixture: ComponentFixture<VerifyEmail>;
  let navigated: string[];
  const el = () => fixture.nativeElement as HTMLElement;

  function open(query: Record<string, string>, signedIn = false) {
    localStorage.clear();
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
    router.navigate = (async () => true) as never;
    if (signedIn) TestBed.inject(SessionStore).set({ accessToken: 'a', refreshToken: 'r', user: { id: '1', email: 'a@b.co', fullName: 'Ana', emailVerified: false } });
    fixture = TestBed.createComponent(VerifyEmail);
    fixture.detectChanges();
  }

  it('confirma el correo al abrir el enlace y actualiza la sesión', async () => {
    open({ token: TOKEN }, true);
    expect(el().textContent).toContain('Confirmando');
    TestBed.inject(HttpTestingController).expectOne('/api/auth/verify-email').flush(null, { status: 204, statusText: 'No Content' });
    await tick();
    fixture.detectChanges();
    expect(el().textContent).toContain('Correo confirmado');
    expect(TestBed.inject(SessionStore).user()?.emailVerified).toBe(true);
    el().querySelector<HTMLButtonElement>('.main')!.click();
    expect(navigated).toEqual(['/inicio']);
  });

  it('sin sesión el botón lleva al acceso', async () => {
    open({ token: TOKEN });
    TestBed.inject(HttpTestingController).expectOne('/api/auth/verify-email').flush(null, { status: 204, statusText: 'No Content' });
    await tick();
    fixture.detectChanges();
    el().querySelector<HTMLButtonElement>('.main')!.click();
    expect(navigated).toEqual(['/acceso']);
  });

  it('un enlace vencido muestra el mensaje de la API', async () => {
    open({ token: TOKEN });
    TestBed.inject(HttpTestingController).expectOne('/api/auth/verify-email').flush({ message: 'El enlace no es válido o ya venció.' }, { status: 400, statusText: 'x' });
    await tick();
    fixture.detectChanges();
    expect(el().textContent).toContain('No pudimos confirmar');
    expect(el().textContent).toContain('ya venció');
  });

  it('sin token no llama a la API y lo explica', async () => {
    open({});
    TestBed.inject(HttpTestingController).expectNone('/api/auth/verify-email');
    await tick();
    fixture.detectChanges();
    expect(el().textContent).toContain('incompleto');
  });
});
