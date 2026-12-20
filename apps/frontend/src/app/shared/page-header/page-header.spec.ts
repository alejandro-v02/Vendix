import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageHeader } from './page-header';

@Component({
  imports: [PageHeader],
  template: `<app-page-header description="Todo tu stock."><button>Nuevo producto</button></app-page-header>`,
})
class Host {}

describe('PageHeader', () => {
  it('muestra la descripción y las acciones', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('p')?.textContent).toBe('Todo tu stock.');
    expect(page.querySelector('.actions button')?.textContent).toBe('Nuevo producto');
  });
});
