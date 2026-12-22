import { Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { Skeleton } from '../skeleton/skeleton';
import { StatusPill, Tone } from '../status-pill/status-pill';

/**
 * Cifra clave de un vistazo: ventas, ganancia, gastos.
 * El color de acento se toma de `--accent` (si no existe, el azul de Vendix).
 */
@Component({
  selector: 'app-stat-card',
  imports: [Icon, Skeleton, StatusPill],
  template: `
    <article class="vx-glass stat">
      <header>
        @if (icon()) {
          <span class="badge"><app-icon [name]="icon()!" [size]="18" /></span>
        }
        <span class="label">{{ label() }}</span>
        @if (!loading() && delta()) {
          <app-status-pill class="delta" [tone]="tone()">{{ delta() }}</app-status-pill>
        }
      </header>
      @if (loading()) {
        <app-skeleton width="60%" height="34px" />
      } @else {
        <span class="value">{{ value() }}</span>
        @if (progress() !== undefined) {
          <div class="range" role="progressbar" aria-label="Avance" [attr.aria-valuenow]="progress()" aria-valuemin="0" aria-valuemax="100">
            <span class="meter" [style.width.%]="progress()"></span>
          </div>
        }
        @if (hint()) {
          <span class="hint">{{ hint() }}</span>
        }
      }
    </article>
  `,
  styles: `
    :host { display: block; }
    .stat {
      --a: var(--accent, var(--vx-primary));
      --a2: var(--accent-2, var(--a));
      position: relative; display: flex; flex-direction: column; gap: 12px; box-sizing: border-box; height: 100%; padding: 20px;
      border-color: color-mix(in srgb, var(--a) 28%, var(--vx-border));
      transition: transform 0.35s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.35s ease;
    }
    .stat::after { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; box-shadow: 0 14px 30px -16px color-mix(in srgb, var(--a) 60%, transparent); opacity: 0; transition: opacity 0.35s ease; pointer-events: none; }
    .stat:hover::after { opacity: 1; }
    .stat:hover {
      transform: translateY(-3px);
      border-color: color-mix(in srgb, var(--a) 70%, transparent);
    }
    header { display: flex; align-items: center; gap: 10px; }
    .badge {
      display: grid; place-items: center; flex: none; width: 34px; height: 34px; border-radius: 50%;
      background: linear-gradient(135deg, var(--a), var(--a2)); color: #fff;
      transition: transform 0.35s cubic-bezier(0.22, 0.8, 0.2, 1);
    }
    .stat:hover .badge { transform: scale(1.08) rotate(-6deg); }
    .label { flex: 1; min-width: 0; color: var(--vx-muted); font-size: 14px; font-weight: 600; }
    .value { font: 700 30px Inter, system-ui, sans-serif; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
    .range { overflow: hidden; height: 8px; border-radius: 4px; background: color-mix(in srgb, var(--a) 16%, transparent); }
    .meter {
      display: block; height: 100%; border-radius: 4px; transform-origin: left;
      background: linear-gradient(90deg, var(--a), var(--a2));
      animation: vx-meter 1s cubic-bezier(0.22, 0.8, 0.2, 1) 0.3s backwards;
    }
    .hint { color: var(--vx-muted); font-size: 12px; }
    @keyframes vx-meter { from { transform: scaleX(0); } }
    @media (prefers-reduced-motion: reduce) {
      .stat, .stat::after, .badge { transition: none; } .stat:hover, .stat:hover .badge { transform: none; } .meter { animation: none; }
    }

    @media (min-width: 900px) {
      .stat { justify-content: space-between; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .stat { gap: 7px; padding: 14px 16px; }
      .badge { width: 28px; height: 28px; }
      .value { font-size: 22px; }
      .hint { display: none; }
    }
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input('');
  readonly delta = input<string>();
  readonly hint = input<string>();
  readonly tone = input<Tone>('neutral');
  readonly loading = input(false);
  readonly icon = input<IconName>();
  /** Avance de 0 a 100 hacia una meta; si falta, no se dibuja la barra. */
  readonly progress = input<number>();
}
