import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ApiError } from '../../../core/api/api-error';
import { HealthService } from '../../../core/api/health.service';
import { Card } from '../../../shared/card/card';
import { Skeleton } from '../../../shared/skeleton/skeleton';
import { StatusPill } from '../../../shared/status-pill/status-pill';

type State = { kind: 'loading' } | { kind: 'ok' } | { kind: 'error'; message: string };

/** Comprueba que Vendix puede hablar con su servidor y su base de datos. */
@Component({
  selector: 'app-system-status',
  imports: [MatButtonModule, Card, Skeleton, StatusPill],
  template: `
    <app-card heading="Estado del sistema" subtitle="Conexión con el servidor y la base de datos">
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
    </app-card>
  `,
  styles: `
    :host { display: block; width: min(100%, 640px); margin: 24px auto 0; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; color: var(--vx-muted); }
    .message { flex: 1 1 220px; }
    .lines { display: flex; flex-direction: column; gap: 12px; }
  `,
})
export class SystemStatus {
  private readonly health = inject(HealthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<State>({ kind: 'loading' });

  constructor() {
    this.refresh();
  }

  protected errorMessage(): string {
    const state = this.state();
    return state.kind === 'error' ? state.message : '';
  }

  protected refresh(): void {
    this.state.set({ kind: 'loading' });
    this.health
      .check()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) =>
          this.state.set(
            result.status === 'ok' && result.database === 'up'
              ? { kind: 'ok' }
              : { kind: 'error', message: 'El servidor responde, pero la base de datos no.' },
          ),
        error: (error: unknown) =>
          this.state.set({
            kind: 'error',
            message: error instanceof ApiError ? error.message : 'No pudimos comprobar el estado.',
          }),
      });
  }
}
