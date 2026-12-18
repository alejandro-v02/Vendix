import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('muestra la marca, el lema y el botón de tema', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('.brand')?.textContent).toContain('Vendix');
    expect(page.querySelector('h1')?.textContent).toContain('claro como el agua');
    expect(page.querySelector('app-theme-toggle button')).not.toBeNull();
  });
});
