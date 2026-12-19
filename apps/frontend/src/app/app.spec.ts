import { Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('Rutas', () => {
  it('la raíz lleva a Inicio', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/inicio');
  });
});
