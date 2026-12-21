import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ApiError } from '../../../core/api/api-error';
import { HealthService } from '../../../core/api/health.service';
import { Icon } from '../../../shared/icon/icon';
import { Skeleton } from '../../../shared/skeleton/skeleton';
import { StatusPill } from '../../../shared/status-pill/status-pill';

type State = { kind: 'loading' } | { kind: 'ok' } | { kind: 'error'; message: string };

/** Comprueba que Vendix puede hablar con su servidor y su base de datos. */
@Component({
  selector: 'app-system-status',
  imports: [MatButtonModule, Icon, Skeleton, StatusPill],
  template: `
    @if (open()) {
      <aside class="toast" role="status" [class.ok]="state().kind === 'ok'" [class.bad]="state().kind === 'error'">
        <header>
          <strong>Estado del sistema</strong>
          <button type="button" class="close" aria-label="Cerrar notificación" (click)="open.set(false)">
            <app-icon name="close" [size]="16" />
          </button>
        </header>
        @switch (state().kind) {
          @case ('loading') {
            <div class="lines"><app-skeleton width="40%" /><app-skeleton width="70%" /></div>
          }
          @case ('ok') {
            <div class="row">
              <app-status-pill tone="good">Conectado</app-status-pill>
              <span>Servidor y base de datos funcionando.</span>
            </div>
          }
          @case ('error') {
            <div class="row">
              <app-status-pill tone="bad">Sin conexión</app-status-pill>
              <span class="message">{{ errorMessage() }}</span>
              <button matButton="outlined" type="button" (click)="refresh()">Reintentar</button>
            </div>
          }
        }
      </aside>
    }
  `,
  styles: `
    :host { position: fixed; right: 20px; bottom: 20px; z-index: 40; width: min(360px, calc(100vw - 40px)); }
    .toast { --a: var(--vx-muted); position: relative; isolation: isolate; padding: 14px 16px 16px; border: 1px solid light-dark(rgb(255 255 255 / 70%), rgb(255 255 255 / 16%)); border-radius: 20px; background: light-dark(rgb(255 255 255 / 55%), rgb(40 40 44 / 50%)); -webkit-backdrop-filter: blur(14px) saturate(160%); backdrop-filter: blur(14px) saturate(160%); animation: vx-toast 0.6s cubic-bezier(0.22, 0.8, 0.2, 1) 0.5s backwards; }
    .toast.ok { --a: var(--vx-good); }
    .toast.bad { --a: var(--vx-bad); }
    /* Borde difuminado: un halo suave con el color del estado alrededor del vidrio. */
    .toast::before { content: ''; position: absolute; inset: -2px; z-index: -1; padding: 3px; border-radius: 22px; background: linear-gradient(135deg, var(--a), color-mix(in srgb, var(--a) 35%, transparent)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; filter: blur(4px); opacity: 0.6; transition: background 0.4s ease; pointer-events: none; }
    header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-size: 14px; }
    .close { display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 50%; background: var(--vx-hover); color: var(--vx-muted); cursor: pointer; transition: background 0.3s ease, transform 0.3s ease; }
    .close:hover { background: var(--vx-active); transform: rotate(90deg); }
    .close:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; color: var(--vx-muted); font-size: 13px; }
    .message { flex: 1 1 200px; }
    .lines { display: flex; flex-direction: column; gap: 12px; }
    .toast button[matButton] { border: 1px solid var(--vx-border); background: transparent; color: var(--vx-text); }
    @media (max-width: 899px) { :host { right: 12px; bottom: 12px; z-index: 10; width: min(360px, calc(100vw - 24px)); } }
    /* En el teléfono es un aviso pequeño: título, dos líneas y el botón al lado. */
    @media (max-width: 599px) {
      :host { right: 10px; bottom: 10px; left: 10px; width: auto; }
      .toast { padding: 8px 10px 10px 12px; border-radius: 16px; }
      .toast::before { border-radius: 18px; }
      header { margin-bottom: 2px; font-size: 12px; }
      .close { width: 24px; height: 24px; }
      .row { flex-wrap: nowrap; gap: 8px; font-size: 12px; line-height: 1.3; }
      .row app-status-pill { display: none; }
      .message { flex: 1; }
      .lines { gap: 6px; }
      .toast button[matButton] { flex: none; min-width: 0; height: 30px; padding: 0 12px; font-size: 12px; }
    }
    @keyframes vx-toast { from { opacity: 0; transform: translate3d(40px, 0, 0); } }
    @media (prefers-reduced-motion: reduce) { .toast { animation: none; } .close { transition: none; } }
  `,
})
export class SystemStatus {
  private readonly health = inject(HealthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<State>({ kind: 'loading' });
  protected readonly open = signal(true);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.timer));
    this.refresh();
  }

  protected errorMessage(): string {
    const state = this.state();
    return state.kind === 'error' ? state.message : '';
  }

  protected refresh(): void {
    clearTimeout(this.timer);
    this.state.set({ kind: 'loading' });
    this.health
      .check()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          const healthy = result.status === 'ok' && result.database === 'up';
          this.state.set(
            healthy ? { kind: 'ok' } : { kind: 'error', message: 'El servidor responde, pero la base de datos no.' },
          );
          // Si todo va bien, el aviso se retira solo; los errores se quedan.
          if (healthy) this.timer = setTimeout(() => this.open.set(false), 7000);
        },
        error: (error: unknown) =>
          this.state.set({
            kind: 'error',
            message: error instanceof ApiError ? error.message : 'No pudimos comprobar el estado.',
          }),
      });
  }
}
