import { TestBed } from '@angular/core/testing';
import { Inventory } from './inventory';

describe('Inventory', () => {
  it('muestra la promesa del módulo', async () => {
    const fixture = TestBed.createComponent(Inventory);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h2')?.textContent).toContain('inventario');
  });
});
