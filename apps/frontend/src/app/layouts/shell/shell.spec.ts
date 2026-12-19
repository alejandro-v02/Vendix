import { TestBed } from '@angular/core/testing';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PageTitleStrategy } from '../../core/routing/page-title.strategy';
import { pages } from '../../app.routes';
import { Shell } from './shell';

describe('Shell', () => {
  async function setup() {
    TestBed.configureTestingModule({
      providers: [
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
});
