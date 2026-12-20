import { TestBed } from '@angular/core/testing';
import { Guia } from './guia';

describe('Guia', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Guia);
    await fixture.whenStable();
    return fixture;
  }

  it('muestra las cifras en pesos colombianos', async () => {
    const page = (await setup()).nativeElement as HTMLElement;
    const first = page.querySelector('app-stat-card .value')!.textContent!.replace(/\u00a0/g, ' ');
    expect(first).toBe('$ 1.284.500');
  });

  it('simular carga cambia las cifras por marcadores', async () => {
    const fixture = await setup();
    const page = fixture.nativeElement as HTMLElement;

    (page.querySelector('app-page-header button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(page.querySelector('app-stat-card .value')).toBeNull();
    expect(page.querySelectorAll('app-stat-card app-skeleton').length).toBe(4);
  });
});
