import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Access } from '../../core/access/access.service';
import { apiErrorInterceptor } from '../../core/api/api-error';
import { TeamLive } from './team-live';

const tick = () => new Promise((r) => setTimeout(r));
const member = (id: string, role: string, extra = {}) => ({ id, userId: 'u' + id, email: `${id}@ejemplo.com`, fullName: `Persona ${id}`, role, joinedAt: '2026-12-25', isYou: false, ...extra });
const URL = '/api/businesses/current/members';
const INV = `${URL}/invitations`;

describe('TeamLive', () => {
  let backend: HttpTestingController;
  let fixture: ComponentFixture<TeamLive>;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    // jsdom no implementa <dialog>.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
  });

  async function open(actor: 'OWNER' | 'ADMIN', list: unknown[], invitations: unknown[] = []) {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()] });
    TestBed.inject(Access).useBusinessRole(actor);
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TeamLive);
    fixture.detectChanges();
    backend.expectOne(URL).flush(list);
    backend.expectOne(INV).flush(invitations);
    await tick();
    fixture.detectChanges();
  }

  it('lista al equipo; el dueño y uno mismo no se pueden editar', async () => {
    await open('ADMIN', [member('o', 'OWNER'), member('a', 'ADMIN', { isYou: true }), member('m', 'MANAGER')]);
    expect(el().querySelectorAll('li')).toHaveLength(3);
    expect(el().querySelectorAll('select')).toHaveLength(1); // solo el gerente
    expect(el().textContent).toContain('(tú)');
  });

  it('el administrador no ve a otro administrador editable', async () => {
    await open('ADMIN', [member('a', 'ADMIN', { isYou: true }), member('b', 'ADMIN')]);
    expect(el().querySelectorAll('select')).toHaveLength(0);
  });

  it('cambiar el rol llama a la API y actualiza la fila', async () => {
    await open('OWNER', [member('m', 'MANAGER')]);
    const select = el().querySelector('select')!;
    select.value = 'EMPLOYEE';
    select.dispatchEvent(new Event('change'));
    const req = backend.expectOne(`${URL}/m`);
    expect(req.request.body).toEqual({ role: 'EMPLOYEE' });
    req.flush(member('m', 'EMPLOYEE'));
    await tick();
    fixture.detectChanges();
    expect(el().querySelector('select')!.value).toBe('EMPLOYEE');
  });

  it('quitar pide confirmación antes de llamar a la API', async () => {
    await open('OWNER', [member('m', 'MANAGER')]);
    (el().querySelector('.remove') as HTMLButtonElement).click();
    fixture.detectChanges();
    backend.expectNone(`${URL}/m`);
    (el().querySelector('.remove.sure') as HTMLButtonElement).click();
    backend.expectOne(`${URL}/m`).flush(null, { status: 204, statusText: 'No Content' });
    await tick();
    fixture.detectChanges();
    expect(el().querySelectorAll('li')).toHaveLength(0);
  });

  it('agregar valida el correo y muestra el mensaje de la API', async () => {
    await open('OWNER', [member('o', 'OWNER', { isYou: true })]);
    fixture.componentInstance['openAdd']();
    fixture.detectChanges();
    const form = el().querySelector('form')!;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(el().textContent).toContain('correo válido');
    backend.expectNone(URL);

    const input = el().querySelector<HTMLInputElement>('input[name="email"]')!;
    input.value = 'nadie@ejemplo.com';
    input.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    const req = backend.expectOne(URL);
    expect(req.request.body).toEqual({ email: 'nadie@ejemplo.com', role: 'EMPLOYEE' });
    req.flush({ message: 'No hay una cuenta con ese correo.' }, { status: 404, statusText: 'x' });
    await tick();
    fixture.detectChanges();
    expect(el().querySelector('.error')?.textContent).toContain('No hay una cuenta');
  });

  it('lista las invitaciones pendientes y permite cancelarlas', async () => {
    const pending = { id: 'i1', email: 'nueva@ejemplo.com', role: 'MANAGER', expiresAt: new Date(Date.now() + 5 * 86_400_000).toISOString(), createdAt: '2026-12-27', invitation: true };
    await open('OWNER', [member('o', 'OWNER', { isYou: true })], [pending]);
    expect(el().querySelector('.pending')?.textContent).toContain('nueva@ejemplo.com');
    expect(el().querySelector('.pending')?.textContent).toContain('vence en 5 días');
    (el().querySelector('.pending .remove') as HTMLButtonElement).click();
    backend.expectOne(`${INV}/i1`).flush(null, { status: 204, statusText: 'No Content' });
    await tick();
    fixture.detectChanges();
    expect(el().querySelector('.pending')).toBeNull();
  });

  it('agregar un correo sin cuenta manda la invitación y la deja pendiente', async () => {
    await open('OWNER', [member('o', 'OWNER', { isYou: true })]);
    fixture.componentInstance['openAdd']();
    fixture.detectChanges();
    const input = el().querySelector<HTMLInputElement>('input[name="email"]')!;
    input.value = 'sincuenta@ejemplo.com';
    input.dispatchEvent(new Event('input'));
    el().querySelector('form')!.dispatchEvent(new Event('submit'));
    const pending = { id: 'i2', email: 'sincuenta@ejemplo.com', role: 'EMPLOYEE', expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(), createdAt: '2026-12-27', invitation: true };
    backend.expectOne(URL).flush(pending, { status: 202, statusText: 'Accepted' });
    await tick();
    backend.expectOne(URL).flush([member('o', 'OWNER', { isYou: true })]);
    backend.expectOne(INV).flush([pending]);
    await tick();
    fixture.detectChanges();
    expect(el().querySelector('.pending')?.textContent).toContain('sincuenta@ejemplo.com');
  });

  it('si no carga ofrece reintentar', async () => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting()] });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TeamLive);
    fixture.detectChanges();
    backend.expectOne(URL).flush(null, { status: 500, statusText: 'x' });
    backend.expectOne(INV).flush([]);
    await tick();
    fixture.detectChanges();
    expect(el().querySelector('[role="alert"]')?.textContent).toContain('Reintentar');
  });
});
