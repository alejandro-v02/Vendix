import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SessionStore } from '../../../core/auth/session.store';
import { VerifyBanner } from './verify-banner';

const tick = () => new Promise((r) => setTimeout(r));
const user = (emailVerified?: boolean) => ({ id: '1', email: 'ana@ejemplo.com', fullName: 'Ana', emailVerified });

describe('VerifyBanner', () => {
  let fixture: ComponentFixture<VerifyBanner>;
  const el = () => fixture.nativeElement as HTMLElement;

  function open(setup: (s: SessionStore) => void) {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    setup(TestBed.inject(SessionStore));
    fixture = TestBed.createComponent(VerifyBanner);
    fixture.detectChanges();
  }

  it('aparece con cuenta sin verificar y nombra el correo', () => {
    open((s) => s.set({ accessToken: 'a', refreshToken: 'r', user: user(false) }));
    expect(el().querySelector('.banner')).not.toBeNull();
    expect(el().textContent).toContain('ana@ejemplo.com');
  });

  it('no aparece si ya está verificado, si no se sabe, en demostración ni sin sesión', () => {
    open((s) => s.set({ accessToken: 'a', refreshToken: 'r', user: user(true) }));
    expect(el().querySelector('.banner')).toBeNull();
    open((s) => s.set({ accessToken: 'a', refreshToken: 'r', user: user(undefined) }));
    expect(el().querySelector('.banner')).toBeNull();
    open((s) => s.enterDemo());
    expect(el().querySelector('.banner')).toBeNull();
    open(() => undefined);
    expect(el().querySelector('.banner')).toBeNull();
  });

  it('se puede ocultar', () => {
    open((s) => s.set({ accessToken: 'a', refreshToken: 'r', user: user(false) }));
    el().querySelector<HTMLButtonElement>('.close')!.click();
    fixture.detectChanges();
    expect(el().querySelector('.banner')).toBeNull();
  });

  it('reenviar llama a la API y deja el botón en «Enviado»', async () => {
    open((s) => s.set({ accessToken: 'a', refreshToken: 'r', user: user(false) }));
    el().querySelector<HTMLButtonElement>('.send')!.click();
    TestBed.inject(HttpTestingController).expectOne('/api/auth/resend-verification').flush({ sent: true });
    await tick();
    fixture.detectChanges();
    expect(el().querySelector('.send')?.textContent).toContain('Enviado');
    expect(el().querySelector<HTMLButtonElement>('.send')!.disabled).toBe(true);
  });
});
