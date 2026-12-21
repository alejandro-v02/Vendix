import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SearchFocus } from '../../../../core/search/search-focus';
import { Icon, IconName } from '../../../../shared/icon/icon';

interface Notice {
  title: string;
  detail: string;
  icon: IconName;
  color: string;
  path: string;
  key: string;
}

/** Campana de avisos. Datos simulados; cada aviso lleva a lo que lo causó. */
@Component({
  selector: 'app-notifications',
  imports: [Icon],
  host: { '(focusout)': 'onFocusOut($event)', '(keydown.escape)': 'open.set(false)' },
  template: `
    <button type="button" class="round" [attr.aria-label]="'Notificaciones: ' + unread() + ' sin leer'" [attr.aria-expanded]="open()" (click)="open.set(!open())">
      <app-icon name="bell" [size]="19" />
      @if (unread()) { <span class="count" aria-hidden="true">{{ unread() }}</span> }
    </button>

    @if (open()) {
      <div class="panel" tabindex="-1">
        <header>
          <strong>Notificaciones</strong>
          @if (unread()) { <button type="button" class="read" (click)="read.set(true)">Marcar como leídas</button> }
        </header>
        @for (n of notices; track n.title) {
          <button type="button" class="notice" [class.new]="!read()" (click)="go(n)">
            <span class="badge" [style.background]="n.color"><app-icon [name]="n.icon" [size]="17" /></span>
            <span><strong>{{ n.title }}</strong><small>{{ n.detail }}</small></span>
          </button>
        }
      </div>
    }
  `,
  styleUrls: ['../_panel.scss'],
  styles: `
    :host { position: relative; }
    .count { position: absolute; top: -4px; right: -4px; display: grid; place-items: center; min-width: 18px; height: 18px; border-radius: 99px; background: linear-gradient(135deg, #ff3d8b, #ff5a36); color: #fff; font-size: 11px; font-weight: 800; }
    .panel { width: 330px; outline: none; }
    header { display: flex; align-items: center; justify-content: space-between; padding: 6px 10px 10px; }
    .read { border: 0; background: none; color: var(--vx-primary); font: 600 12px inherit; cursor: pointer; }
    .notice { display: flex; align-items: center; gap: 12px; width: 100%; padding: 9px 10px; border: 0; border-radius: 12px; background: transparent; color: var(--vx-text); font: inherit; text-align: left; cursor: pointer; transition: background 0.25s ease; }
    .notice:hover { background: color-mix(in srgb, #7c5cff 22%, transparent); }
    .notice > span:last-child { display: flex; flex: 1; flex-direction: column; font-size: 13px; }
    .notice.new::after { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #8a4dff; }
    .badge { display: grid; flex: none; place-items: center; width: 34px; height: 34px; border-radius: 10px; color: #fff; }
    small { color: var(--vx-muted); }
  `,
})
export class Notifications {
  private readonly router = inject(Router);
  private readonly focus = inject(SearchFocus);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly open = signal(false);
  protected readonly read = signal(false);

  protected readonly notices: Notice[] = [
    { title: 'Tenis urbanos agotado', detail: 'Talla 40 · Blanco', icon: 'alert', color: 'linear-gradient(135deg, #ff4d5e, #ff3d8b)', path: '/inventario', key: 'Tenis urbanos 40 · Blanco' },
    { title: 'Quedan 2 camisetas', detail: 'Camiseta básica M · Negro', icon: 'box', color: 'linear-gradient(135deg, #ffb300, #ff5a36)', path: '/inventario', key: 'Camiseta básica M · Negro' },
    { title: 'Pago vencido', detail: 'Publicidad en redes · $ 300.000', icon: 'wallet', color: 'linear-gradient(135deg, #8a4dff, #ff3d8b)', path: '/gastos', key: 'Publicidad en redes' },
    { title: 'Pedido en camino', detail: 'Calzado Andino · OC-1041', icon: 'truck', color: 'linear-gradient(135deg, #00c6ff, #2f6bff)', path: '/compras', key: 'Calzado Andino OC-1041' },
  ];
  protected readonly unread = computed(() => (this.read() ? 0 : this.notices.length));

  protected go(notice: Notice): void {
    this.open.set(false);
    this.focus.show(notice.path, notice.key);
    void this.router.navigateByUrl(notice.path);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }
}
