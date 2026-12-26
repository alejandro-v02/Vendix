import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NAV_ITEMS } from './core/navigation/nav-items';
import { pages, routes } from './app.routes';
import { SessionStore } from './core/auth/session.store';

describe('Rutas', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('sin sesión el panel lleva a /acceso', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    await RouterTestingHarness.create('/inventario');
    expect(TestBed.inject(Router).url).toBe('/acceso');
  }, 20000);

  it('la raíz lleva a Inicio', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    TestBed.inject(SessionStore).enterDemo();
    const harness = await RouterTestingHarness.create('/');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/inicio');
  }, 20000);

  it('cada destino del menú tiene página y título', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    TestBed.inject(SessionStore).enterDemo();
    const router = TestBed.inject(Router);
    for (const item of NAV_ITEMS) {
      const route = pages.find((r) => '/' + r.path === item.path);
      expect(route?.title).toBe(item.label);
      expect(await router.navigateByUrl(item.path)).toBe(true);
    }
  });
});
