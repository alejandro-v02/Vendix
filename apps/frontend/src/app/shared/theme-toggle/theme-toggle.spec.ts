import { TestBed } from '@angular/core/testing';
import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  it('cambia el tema y actualiza su etiqueta', async () => {
    localStorage.setItem('vendix.theme', 'light');
    const fixture = TestBed.createComponent(ThemeToggle);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Cambiar a tema oscuro');

    button.click();
    await fixture.whenStable();

    expect(button.getAttribute('aria-label')).toBe('Cambiar a tema claro');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });
});
