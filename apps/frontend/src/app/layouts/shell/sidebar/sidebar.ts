import { Component, effect, ElementRef, inject, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Access } from '../../../core/access/access.service';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  host: { '(window:resize)': 'onResize()' },
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  protected readonly items = inject(Access).items;

  /** Se emite al elegir un destino, para que el panel móvil se cierre. */
  readonly navigated = output<void>();

  protected readonly active = signal(0);
  protected readonly height = signal(44);
  /** La primera colocación es instantánea; solo las siguientes se animan. */
  protected readonly ready = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // Si cambia el rol, los enlaces se corren: la píldora se recoloca sobre el destino activo.
    effect(() => {
      this.items();
      requestAnimationFrame(() => this.onResize());
    });
  }

  protected onResize(): void {
    const link = this.host.nativeElement.querySelector<HTMLElement>('nav a.active');
    if (link) this.place(link);
  }

  protected place(link: HTMLElement): void {
    this.height.set(link.offsetHeight);
    this.active.set(link.offsetTop);
    if (!this.ready()) requestAnimationFrame(() => this.ready.set(true));
  }
}
