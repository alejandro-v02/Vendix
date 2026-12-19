import { TestBed } from '@angular/core/testing';
import { Sales } from './sales';

describe('Sales', () => {
  it('muestra la promesa del módulo', async () => {
    const fixture = TestBed.createComponent(Sales);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h2')?.textContent).toContain('Vende');
  });
});
