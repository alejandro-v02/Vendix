import { TestBed } from '@angular/core/testing';
import { ComingSoon } from './coming-soon';

describe('ComingSoon', () => {
  it('muestra el título, la descripción y la etiqueta', async () => {
    const fixture = TestBed.createComponent(ComingSoon);
    fixture.componentRef.setInput('heading', 'Tu inventario');
    fixture.componentRef.setInput('description', 'Productos y stock.');
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Tu inventario');
    expect(text).toContain('Productos y stock.');
    expect(text).toContain('Muy pronto');
  });
});
