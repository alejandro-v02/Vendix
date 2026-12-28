import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { PageSkeleton } from '../../shared/page-skeleton/page-skeleton';
import { LayoutService } from '../../core/layout/layout.service';
import { Sidebar } from './sidebar/sidebar';
import { Topbar } from './topbar/topbar';
import { VerifyBanner } from './verify-banner/verify-banner';

@Component({
  selector: 'app-shell',
  imports: [PageSkeleton, RouterOutlet, Sidebar, Topbar, VerifyBanner],
  host: { '(document:keydown.escape)': 'layout.close()', '(window:resize)': 'onResize()' },
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly layout = inject(LayoutService);

  /** Esqueleto que se muestra un instante al abrir o recargar la app (carga simulada). */
  protected readonly loading = signal(false);
  protected readonly path = signal('');
  private readonly router = inject(Router);
  private timer?: ReturnType<typeof setTimeout>;
  private shown = false;

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    // Con el menú abierto el fondo no se desplaza.
    effect(() => root.classList.toggle('vx-locked', this.layout.sidebarOpen()));
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      root.classList.remove('vx-locked');
    });
  }

  // En escritorio el menú es fijo: no puede quedar «abierto» bloqueando la página.
  protected onResize(): void {
    if (window.innerWidth >= 900) this.layout.close();
  }

  /** Solo la primera pantalla: al cambiar de módulo se entra directo. */
  protected showSkeleton(): void {
    if (this.shown) return;
    this.shown = true;
    const url = this.router.getCurrentNavigation()?.finalUrl?.toString() ?? this.router.url;
    this.path.set(url.split(/[?#]/)[0].slice(1));
    this.loading.set(true);
    this.timer = setTimeout(() => this.loading.set(false), 450);
  }

  // Un href="#contenido" real chocaría con el router; se mueve el foco a mano.
  protected skipToContent(event: Event, target: HTMLElement): void {
    event.preventDefault();
    target.focus();
  }
}
