import { Component, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../shared/icon/icon';

/** Cuenta: accesos a ajustes, plan y salida. Datos simulados. */
@Component({
  selector: 'app-user-menu',
  imports: [Icon, RouterLink],
  host: { '(focusout)': 'onFocusOut($event)', '(keydown.escape)': 'open.set(false)' },
  template: `
    <button type="button" class="avatar" aria-label="Tu cuenta" [attr.aria-expanded]="open()" (click)="open.set(!open())">A</button>
    @if (open()) {
      <nav class="panel" aria-label="Tu cuenta" (click)="open.set(false)">
        <p><strong>Alejandro</strong><small>Tienda La Esquina · Dueño</small></p>
        <a routerLink="/configuracion"><app-icon name="gear" [size]="17" />Configuración</a>
        <a routerLink="/planes"><app-icon name="star" [size]="17" />Mi plan</a>
        <a routerLink="/acceso"><app-icon name="close" [size]="17" />Cerrar sesión</a>
      </nav>
    }
  `,
  styleUrls: ['../_panel.scss'],
  styles: `
    :host { position: relative; }
    .avatar { flex: none; width: var(--round, 42px); height: var(--round, 42px); border: 0; border-radius: 50%; background: linear-gradient(135deg, #2f6bff, #8a4dff); color: #fff; font: 800 16px Inter, system-ui, sans-serif; cursor: pointer; }
    .panel { display: flex; flex-direction: column; width: 230px; }
    p { display: flex; flex-direction: column; margin: 0 0 6px; padding: 8px 10px 12px; border-bottom: 1px solid var(--vx-border); }
    small { color: var(--vx-muted); font-size: 12px; }
    a { display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 10px; color: var(--vx-text); font-size: 14px; text-decoration: none; }
    a:hover, a:focus-visible { background: color-mix(in srgb, #7c5cff 22%, transparent); outline: none; }
  `,
})
export class UserMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly open = signal(false);

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }
}
