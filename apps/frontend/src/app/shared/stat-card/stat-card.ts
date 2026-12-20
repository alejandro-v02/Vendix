import { Component, input } from '@angular/core';
import { Skeleton } from '../skeleton/skeleton';
import { StatusPill, Tone } from '../status-pill/status-pill';

/** Cifra clave de un vistazo: ventas, ganancia, gastos. */
@Component({
  selector: 'app-stat-card',
  imports: [Skeleton, StatusPill],
  template: `
    <article class="vx-glass stat">
      <span class="label">{{ label() }}</span>
      @if (loading()) {
        <app-skeleton width="60%" height="34px" />
      } @else {
        <span class="value">{{ value() }}</span>
        @if (delta() || hint()) {
          <div class="foot">
            @if (delta()) {
              <app-status-pill [tone]="tone()">{{ delta() }}</app-status-pill>
            }
            @if (hint()) {
              <span class="hint">{{ hint() }}</span>
            }
          </div>
        }
      }
    </article>
  `,
  styles: `
    :host { display: block; }
    .stat { display: flex; flex-direction: column; gap: 10px; box-sizing: border-box; height: 100%; padding: 20px; transition: transform 0.2s, border-color 0.2s; }
    .stat:hover { transform: translateY(-3px); border-color: var(--vx-primary); }
    .label { color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    .value { font: 700 26px Sora, system-ui, sans-serif; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
    .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .hint { color: var(--vx-muted); font-size: 12px; }
    @media (prefers-reduced-motion: reduce) { .stat { transition: none; } .stat:hover { transform: none; } }
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input('');
  readonly delta = input<string>();
  readonly hint = input<string>();
  readonly tone = input<Tone>('neutral');
  readonly loading = input(false);
}
