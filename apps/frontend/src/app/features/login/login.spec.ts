import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { apiErrorInterceptor } from '../../core/api/api-error';
import { SessionStore } from '../../core/auth/session.store';
import { InvitationApi } from '../../core/auth/invitation.api';
import { Login } from './login';

const tokens = { accessToken: 'a', refreshToken: 'r', user: { id: '1', email: 'ana@ejemplo.com', fullName: 'Ana', emailVerified: false } };
const biz = { id: 'b1', name: 'Tienda', slug: 't', currency: 'COP', timezone: 'America/Bogota', role: 'OWNER' };
const tick = () => new Promise((r) => setTimeout(r));
/** Espera a que ocurra algo asíncrono, como la salida animada de la tarjeta. */
const until = async (done: () => boolean) => {
  for (let i = 0; i < 100 && !done(); i++) await new Promise((r) => setTimeout(r, 20));
};

describe('Login', () => {
  let backend: HttpTestingController;
  let root: HTMLElement;
  let navigated: string[];

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()],
    });
    navigated = [];
    TestBed.inject(Router).navigateByUrl = (async (url: string) => { navigated.push(url); return true; }) as never;
    backend = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    root = fixture.nativeElement;
    (root as HTMLElement & { fixture?: unknown }).fixture = fixture;
  });

  const fixture = () => (root as unknown as { fixture: { detectChanges(): void } }).fixture;
  const type = (name: string, value: string) => {
    const input = root.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture().detectChanges();
  };
  const submit = async () => {
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture().detectChanges();
    await tick();
  };

  it('no envía nada si faltan datos y explica qué corregir', async () => {
    await submit();
    expect(root.textContent).toContain('Escribe tu correo');
    expect(root.textContent).toContain('Escribe tu contraseña');
    backend.expectNone(() => true);
  });

  it('al iniciar con un solo negocio entra al panel', async () => {
    type('email', ' ana@ejemplo.com ');
    type('password', 'secreta123');
    await submit();
    const login = backend.expectOne('/api/auth/login');
    expect(login.request.body).toEqual({ email: 'ana@ejemplo.com', password: 'secreta123' });
    login.flush(tokens);
    await tick();
    backend.expectOne('/api/businesses').flush([biz]);
    await tick();
    backend.expectOne('/api/businesses/current').flush({ ...biz, permissions: [] });
    await until(() => navigated.length > 0);
    expect(navigated).toEqual(['/inicio']);
    expect(TestBed.inject(SessionStore).signedIn()).toBe(true);
  });

  it('muestra el mensaje de la API cuando las credenciales fallan', async () => {
    type('email', 'ana@ejemplo.com');
    type('password', 'mala');
    await submit();
    backend.expectOne('/api/auth/login').flush({ message: 'Correo o contraseña incorrectos' }, { status: 401, statusText: 'x' });
    await tick();
    fixture().detectChanges();
    expect(root.querySelector('.error')?.textContent).toContain('Correo o contraseña incorrectos');
    expect(root.querySelector('input[name="email"]')?.getAttribute('data-shake')).toBeNull(); // los campos estaban bien
    expect(navigated).toEqual([]);
  });

  it('crear la cuenta valida 8 caracteres, registra y luego inicia sesión', async () => {
    root.querySelectorAll<HTMLButtonElement>('.tabs button')[1].click();
    fixture().detectChanges();
    type('fullName', 'Ana Pérez');
    type('email', 'ana@ejemplo.com');
    type('password', 'corta');
    await submit();
    expect(root.textContent).toContain('al menos 8 caracteres');
    backend.expectNone(() => true);

    type('password', 'una-clave-larga');
    await submit();
    backend.expectOne('/api/auth/register').flush({});
    await tick();
    backend.expectOne('/api/auth/login').flush(tokens);
    await tick();
    backend.expectOne('/api/businesses').flush([]);
    await tick();
    fixture().detectChanges();
    expect(root.textContent).toContain('Crea tu primer negocio');
  });

  it('al fallar la validación los campos malos tiemblan y se alterna para poder repetirlo', async () => {
    await submit();
    const shake = () => root.querySelector('input[name="email"]')!.getAttribute('data-shake');
    const first = shake();
    expect(first).not.toBeNull();
    await submit();
    expect(shake()).not.toBe(first);
  });

  it('mostrar la contraseña y el medidor al crear la cuenta', () => {
    const pass = () => root.querySelector<HTMLInputElement>('input[name="password"]')!;
    expect(pass().type).toBe('password');
    root.querySelector<HTMLButtonElement>('.peek')!.click();
    fixture().detectChanges();
    expect(pass().type).toBe('text');
    root.querySelectorAll<HTMLButtonElement>('.tabs button')[1].click();
    type('password', 'Abcdefghijk1!');
    expect(root.querySelector('.meter')?.classList.contains('open')).toBe(true);
    expect(root.querySelector('.meter small')?.textContent).toContain('Fuerte');
  });

  it('«¿Olvidaste tu contraseña?» pide el correo, lo valida y confirma el envío', async () => {
    root.querySelector<HTMLButtonElement>('.forgot')!.click();
    fixture().detectChanges();
    await tick();
    fixture().detectChanges();
    expect(root.textContent).toContain('enlace para elegir una contraseña nueva');
    await submit();
    expect(root.textContent).toContain('Escribe tu correo');
    backend.expectNone(() => true);

    type('email', 'ana@ejemplo.com');
    await submit();
    const req = backend.expectOne('/api/auth/forgot-password');
    expect(req.request.body).toEqual({ email: 'ana@ejemplo.com' });
    req.flush({ message: 'ok' });
    await tick();
    fixture().detectChanges();
    expect(root.textContent).toContain('Revisa tu correo');
    expect(root.textContent).toContain('ana@ejemplo.com');
  });

  it('al llegar desde una invitación escribe el correo invitado y avisa', async () => {
    sessionStorage.setItem('vendix.invitation', 'tok-1234567890123456789');
    const f = TestBed.createComponent(Login);
    f.detectChanges();
    backend.expectOne((r) => r.url === '/api/invitations/preview').flush({ email: 'ana@ejemplo.com', role: 'MANAGER', businessName: 'Tienda La Esquina', inviterName: 'Carlos' });
    await tick();
    f.detectChanges();
    const node = f.nativeElement as HTMLElement;
    expect(node.querySelector('.hint')?.textContent).toContain('Carlos te invitó a Tienda La Esquina');
    expect(node.querySelector<HTMLInputElement>('input[name="email"]')!.value).toBe('ana@ejemplo.com');
    sessionStorage.clear();
  });

  it('tras iniciar sesión acepta la invitación pendiente y elige ese negocio', async () => {
    sessionStorage.setItem('vendix.invitation', 'tok-1234567890123456789');
    type('email', 'ana@ejemplo.com');
    type('password', 'secreta123');
    await submit();
    backend.expectOne('/api/auth/login').flush(tokens);
    await tick();
    backend.expectOne('/api/invitations/accept').flush({ businessId: 'b1' });
    await tick();
    expect(TestBed.inject(SessionStore).businessId()).toBe('b1');
    expect(TestBed.inject(SessionStore).user()?.emailVerified).toBe(true);
    expect(TestBed.inject(InvitationApi).pending()).toBeNull();
    backend.expectOne('/api/businesses').flush([biz]);
    await tick();
    backend.expectOne('/api/businesses/current').flush({ ...biz, permissions: [] });
    await until(() => navigated.length > 0);
    expect(navigated).toEqual(['/inicio']);
  });

  it('el modo demostración entra sin cuenta', async () => {
    root.querySelector<HTMLButtonElement>('.ghost')!.click();
    expect(TestBed.inject(SessionStore).demo()).toBe(true);
    await until(() => navigated.length > 0);
    expect(navigated).toEqual(['/inicio']);
  });
});
