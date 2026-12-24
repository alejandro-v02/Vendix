import { Component, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Access } from '../../../../core/access/access.service';
import { ROLES, ROLE_LABELS, Role } from '../../../../core/access/access';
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
        <p><strong>Alejandro</strong><small>Tienda La Esquina · {{ access.label() }}</small></p>
        @if (access.canOpen('/configuracion')) { <a routerLink="/configuracion"><app-icon name="gear" [size]="17" />Configuración</a> }
        @if (access.canOpen('/planes')) { <a routerLink="/planes"><app-icon name="star" [size]="17" />Mi plan</a> }
        <a routerLink="/acceso"><app-icon name="close" [size]="17" />Cerrar sesión</a>
        <div class="view" role="group" aria-label="Ver el panel como" (click)="$event.stopPropagation()">
          <span>Ver el panel como <em>(prueba)</em></span>
          <div class="roles">
            @for (r of roles; track r) {
              <button type="button" [class.on]="access.role() === r" [attr.aria-pressed]="access.role() === r" (click)="access.setRole(r)">{{ labels[r] }}</button>
            }
          </div>
        </div>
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
    .view { display: flex; flex-direction: column; gap: 8px; margin-top: 6px; padding: 12px 10px 6px; border-top: 1px solid var(--vx-border); }
    .view span { color: var(--vx-muted); font-size: 12px; font-weight: 600; }
    .view em { font-style: normal; font-weight: 400; }
    .roles { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .roles button { min-height: 32px; padding: 0 8px; border: 1px solid var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-text); font: 600 12px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease, background 0.3s ease, color 0.3s ease; }
    .roles button:hover { border-color: var(--vx-primary); }
    .roles button.on { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .roles button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    a:hover, a:focus-visible { background: color-mix(in srgb, #7c5cff 22%, transparent); outline: none; }
  `,
})
export class UserMenu {
  protected readonly access = inject(Access);
  protected readonly roles: readonly Role[] = ROLES;
  protected readonly labels = ROLE_LABELS;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly open = signal(false);

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }
}
