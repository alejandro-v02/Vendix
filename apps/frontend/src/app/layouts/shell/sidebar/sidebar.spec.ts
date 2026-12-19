import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NAV_ITEMS } from '../../../core/navigation/nav-items';
import { Sidebar } from './sidebar';

@Component({ template: '' })
class Dummy {}

describe('Sidebar', () => {
  async function setup() {
    TestBed.configureTestingModule({
      providers: [provideRouter(NAV_ITEMS.map((i) => ({ path: i.path.slice(1), component: Dummy })))],
    });
    const fixture = TestBed.createComponent(Sidebar);
    await fixture.whenStable();
    return fixture;
  }

  it('muestra un enlace por destino', async () => {
    const fixture = await setup();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('nav a');
    expect(Array.from(links).map((a) => a.textContent?.trim())).toEqual(NAV_ITEMS.map((i) => i.label));
  });

  it('marca el destino activo y avisa al navegar', async () => {
    const fixture = await setup();
    const navigated = vi.fn();
    fixture.componentInstance.navigated.subscribe(navigated);

    const link = (fixture.nativeElement as HTMLElement).querySelectorAll('nav a')[1] as HTMLAnchorElement;
    link.click();
    await fixture.whenStable();

    expect(navigated).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe(NAV_ITEMS[1].path);
    expect(link.classList).toContain('active');
    expect(link.getAttribute('aria-current')).toBe('page');
  });
});
