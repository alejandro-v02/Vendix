import { TestBed } from '@angular/core/testing';
import { Home } from './home';

describe('Home', () => {
  it('anuncia el resumen del negocio', async () => {
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h2')?.textContent).toContain('resumen');
  });
});
