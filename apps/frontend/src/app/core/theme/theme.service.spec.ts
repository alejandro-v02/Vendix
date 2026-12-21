import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('respeta el tema guardado', () => {
    localStorage.setItem('vendix.theme', 'dark');
    const service = TestBed.inject(ThemeService);
    expect(service.mode()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('alterna y recuerda la elección', () => {
    localStorage.setItem('vendix.theme', 'light');
    const service = TestBed.inject(ThemeService);
    service.toggle();
    expect(service.mode()).toBe('dark');
    expect(localStorage.getItem('vendix.theme')).toBe('dark');
  });

  it('usa la transición circular desde el punto pulsado cuando el navegador la ofrece', () => {
    localStorage.setItem('vendix.theme', 'light');
    const start = vi.fn((callback: () => void) => callback());
    Object.assign(document, { startViewTransition: start });
    try {
      const service = TestBed.inject(ThemeService);
      service.toggle({ x: 100, y: 40 });
      expect(start).toHaveBeenCalledTimes(1);
      expect(service.mode()).toBe('dark');
      expect(document.documentElement.style.getPropertyValue('--vx-wave-x')).toBe('100px');
    } finally {
      delete (document as unknown as Record<string, unknown>)['startViewTransition'];
    }
  });
});
