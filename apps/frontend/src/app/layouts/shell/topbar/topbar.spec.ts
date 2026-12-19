import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LayoutService } from '../../../core/layout/layout.service';
import { Topbar } from './topbar';

describe('Topbar', () => {
  it('muestra el título de la página y el botón de tema', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Topbar);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h1')?.textContent).toContain('Vendix');
    expect(page.querySelector('app-theme-toggle button')).not.toBeNull();
  });

  it('el botón de menú abre y cierra el panel lateral', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Topbar);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button.menu') as HTMLButtonElement;

    button.click();
    await fixture.whenStable();
    expect(TestBed.inject(LayoutService).sidebarOpen()).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');

    button.click();
    await fixture.whenStable();
    expect(TestBed.inject(LayoutService).sidebarOpen()).toBe(false);
  });
});
