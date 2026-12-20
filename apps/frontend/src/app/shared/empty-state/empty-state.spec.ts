import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EmptyState } from './empty-state';

@Component({
  imports: [EmptyState],
  template: `<app-empty-state heading="Aún no tienes productos" description="Agrega el primero."><button>Agregar producto</button></app-empty-state>`,
})
class Host {}

describe('EmptyState', () => {
  it('explica qué falta y deja la acción a mano', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h3')?.textContent).toBe('Aún no tienes productos');
    expect(page.querySelector('p')?.textContent).toBe('Agrega el primero.');
    expect(page.querySelector('button')?.textContent).toBe('Agregar producto');
    expect(page.querySelector('svg')).not.toBeNull();
  });
});
