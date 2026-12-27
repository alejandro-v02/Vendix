import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { apiErrorInterceptor } from '../../core/api/api-error';
import { SessionStore } from '../../core/auth/session.store';
import { ResetPassword } from './reset-password';

const tick = () => new Promise((r) => setTimeout(r));
const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789';

describe('ResetPassword', () => {
  let backend: HttpTestingController;
  let fixture: ComponentFixture<ResetPassword>;
  let navigated: string[];
  const el = () => fixture.nativeElement as HTMLElement;

  function open(query: Record<string, string> = { token: TOKEN }) {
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
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ResetPassword);
    fixture.detectChanges();
  }
  const type = (name: string, value: string) => {
    const input = el().querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const submit = async () => {
    el().querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await tick();
    fixture.detectChanges();
  };

  it('sin token explica que el enlace está incompleto y ofrece pedir otro', () => {
    open({});
    expect(el().textContent).toContain('Enlace incompleto');
    el().querySelector<HTMLButtonElement>('.main')!.click();
    expect(navigated).toEqual(['/acceso']);
  });

  it('valida la longitud y que las dos contraseñas coincidan antes de enviar', async () => {
    open();
    type('password', 'corta');
    type('confirm', 'otra');
    await submit();
    expect(el().textContent).toContain('al menos 8 caracteres');
    expect(el().textContent).toContain('no coinciden');
    backend.expectNone(() => true);
  });

  it('envía el token con la contraseña nueva, cierra la sesión local y avisa', async () => {
    open();
    TestBed.inject(SessionStore).set({ accessToken: 'a', refreshToken: 'r', user: { id: '1', email: 'a@b.co', fullName: 'Ana' } });
    type('password', 'Clave-nueva-2');
    type('confirm', 'Clave-nueva-2');
    await submit();
    const req = backend.expectOne('/api/auth/reset-password');
    expect(req.request.body).toEqual({ token: TOKEN, password: 'Clave-nueva-2' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await tick();
    fixture.detectChanges();
    expect(el().textContent).toContain('Contraseña cambiada');
    expect(TestBed.inject(SessionStore).signedIn()).toBe(false);
  });

  it('con un enlace vencido muestra el mensaje de la API y ofrece pedir uno nuevo', async () => {
    open();
    type('password', 'Clave-nueva-2');
    type('confirm', 'Clave-nueva-2');
    await submit();
    backend.expectOne('/api/auth/reset-password').flush({ message: 'El enlace no es válido o ya venció. Pide uno nuevo' }, { status: 400, statusText: 'x' });
    await tick();
    fixture.detectChanges();
    expect(el().querySelector('.error')?.textContent).toContain('ya venció');
    expect(el().textContent).toContain('Pedir un enlace nuevo');
  });
});
