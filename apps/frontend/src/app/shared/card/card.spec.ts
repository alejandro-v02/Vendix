import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Card } from './card';

@Component({
  imports: [Card],
  template: `<app-card heading="Ventas" subtitle="Últimos 7 días"><span id="body">contenido</span><button card-actions>Ver todo</button></app-card>`,
})
class Host {}

describe('Card', () => {
  it('muestra encabezado, acciones y contenido', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h3')?.textContent).toBe('Ventas');
    expect(page.querySelector('p')?.textContent).toBe('Últimos 7 días');
    expect(page.querySelector('header button')?.textContent).toBe('Ver todo');
    expect(page.querySelector('#body')).not.toBeNull();
  });

  it('sin título no dibuja encabezado', async () => {
    const fixture = TestBed.createComponent(Card);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('header')).toBeNull();
  });
});
