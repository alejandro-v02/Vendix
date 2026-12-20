import { TestBed } from '@angular/core/testing';
import { ICONS, Icon } from './icon';

describe('Icon', () => {
  it('dibuja el trazo del ícono pedido y se oculta a los lectores de pantalla', async () => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', 'box');
    fixture.componentRef.setInput('size', 24);
    await fixture.whenStable();

    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.querySelector('path')!.getAttribute('d')).toBe(ICONS.box);
    expect(svg.getAttribute('width')).toBe('24');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  it('todos los íconos tienen un trazo válido', () => {
    for (const [name, path] of Object.entries(ICONS)) {
      expect(path, name).toMatch(/^M/);
    }
  });
});
