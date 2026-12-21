import { TestBed } from '@angular/core/testing';
import { Select } from './select';

describe('Select', () => {
  it('elige una opción con el teclado', async () => {
    const fixture = TestBed.createComponent(Select);
    fixture.componentRef.setInput('label', 'Ciudad');
    fixture.componentRef.setInput('options', ['Bogotá', 'Cali']);
    fixture.componentRef.setInput('value', 'Bogotá');
    await fixture.whenStable();

    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    for (const key of ['ArrowDown', 'ArrowDown', 'Enter']) {
      button.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    await fixture.whenStable();

    expect(fixture.componentInstance.value()).toBe('Cali');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
});
