import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LayoutService } from '../../core/layout/layout.service';
import { PageTitleStrategy } from '../../core/routing/page-title.strategy';
import { pages } from '../../app.routes';
import { Shell } from './shell';

describe('Shell', () => {
  async function setup() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: '', component: Shell, children: pages }]),
        { provide: TitleStrategy, useExisting: PageTitleStrategy },
      ],
    });
    const harness = await RouterTestingHarness.create('/inicio');
    await harness.fixture.whenStable();
    return harness;
  }

  it('muestra el menú, la barra superior y la página activa', async () => {
    const page = (await setup()).routeNativeElement as HTMLElement;
    expect(page.querySelector('app-sidebar nav')).not.toBeNull();
    expect(page.querySelector('app-topbar h1')?.textContent).toContain('Inicio');
    expect(page.querySelector('main app-home')).not.toBeNull();
  });

  it('navegar por el menú cambia la página y el título', async () => {
    const harness = await setup();
    const page = harness.routeNativeElement as HTMLElement;

    (page.querySelectorAll('app-sidebar nav a')[1] as HTMLAnchorElement).click();
    await harness.fixture.whenStable();

    expect(page.querySelector('app-topbar h1')?.textContent).toContain('Inventario');
    expect(page.querySelector('main app-inventory')).not.toBeNull();
  });

  it('Escape cierra el panel del menú', async () => {
    const harness = await setup();
    const layout = TestBed.inject(LayoutService);
    layout.toggle();
    expect(layout.sidebarOpen()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await harness.fixture.whenStable();

    expect(layout.sidebarOpen()).toBe(false);
  });

  it('el enlace de saltar mueve el foco al contenido sin cambiar de ruta', async () => {
    const harness = await setup();
    const page = harness.routeNativeElement as HTMLElement;

    (page.querySelector('a.skip') as HTMLAnchorElement).click();

    expect(document.activeElement).toBe(page.querySelector('main'));
    expect(TestBed.inject(Router).url).toBe('/inicio');
  });
});
