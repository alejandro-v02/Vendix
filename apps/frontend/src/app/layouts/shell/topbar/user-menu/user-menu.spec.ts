import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { SessionStore } from '../../../../core/auth/session.store';
import { Workspace } from '../../../../core/auth/workspace';
import { UserMenu } from './user-menu';

const tick = () => new Promise((r) => setTimeout(r));
const user = { id: '1', email: 'ana@ejemplo.com', fullName: 'Ana Pérez' };
const biz = (id: string, name: string, role = 'OWNER') => ({ id, name, slug: id, currency: 'COP', timezone: 'America/Bogota', role });

describe('UserMenu', () => {
  let navigated: string[];

  function open(session: 'real' | 'demo') {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    navigated = [];
    TestBed.inject(Router).navigateByUrl = (async (url: string) => { navigated.push(url); return true; }) as never;
    const store = TestBed.inject(SessionStore);
    if (session === 'demo') store.enterDemo();
    else store.set({ accessToken: 'a', refreshToken: 'r', user });
    const fixture = TestBed.createComponent(UserMenu);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.avatar') as HTMLButtonElement).click();
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => localStorage.clear());

  it('muestra a la persona, su inicial y el negocio activo con su rol', () => {
    const fixture = open('real');
    TestBed.inject(Workspace).current.set({ ...biz('b1', 'Tienda La Esquina', 'MANAGER'), permissions: [] } as never);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.avatar')?.textContent?.trim()).toBe('A');
    expect(el.querySelector('p')?.textContent).toContain('Ana Pérez');
    expect(el.querySelector('p')?.textContent).toContain('Tienda La Esquina');
  });

  it('con cuenta no ofrece el selector de rol de prueba; en demostración sí', () => {
    expect(open('real').nativeElement.querySelector('.view')).toBeNull();
    expect(open('demo').nativeElement.querySelector('.view')).not.toBeNull();
  });

  it('cambiar de negocio solo aparece con más de uno y vuelve a elegir', () => {
    const fixture = open('real');
    expect(fixture.nativeElement.textContent).not.toContain('Cambiar de negocio');
    TestBed.inject(Workspace).businesses.set([biz('a', 'A'), biz('b', 'B')] as never);
    fixture.detectChanges();
    const button = [...fixture.nativeElement.querySelectorAll('.item')].find((b) => (b as HTMLElement).textContent?.includes('Cambiar')) as HTMLButtonElement;
    button.click();
    expect(TestBed.inject(SessionStore).businessId()).toBeNull();
    expect(navigated).toEqual(['/acceso']);
  });

  it('cerrar sesión avisa a la API, borra la sesión y lleva a /acceso', async () => {
    const fixture = open('real');
    const backend = TestBed.inject(HttpTestingController);
    const button = [...fixture.nativeElement.querySelectorAll('.item')].find((b) => (b as HTMLElement).textContent?.includes('Cerrar')) as HTMLButtonElement;
    button.click();
    await tick();
    backend.expectOne('/api/auth/logout').flush(null, { status: 204, statusText: 'No Content' });
    await tick();
    expect(TestBed.inject(SessionStore).signedIn()).toBe(false);
    expect(navigated).toEqual(['/acceso']);
  });

  it('cerrar sesión en demostración no llama a la API', async () => {
    const fixture = open('demo');
    const backend = TestBed.inject(HttpTestingController);
    const button = [...fixture.nativeElement.querySelectorAll('.item')].find((b) => (b as HTMLElement).textContent?.includes('Cerrar')) as HTMLButtonElement;
    button.click();
    await tick();
    backend.expectNone(() => true);
    expect(TestBed.inject(SessionStore).demo()).toBe(false);
    expect(navigated).toEqual(['/acceso']);
  });
});
