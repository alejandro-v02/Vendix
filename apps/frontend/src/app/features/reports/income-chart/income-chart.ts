import { Component, computed, input, signal } from '@angular/core';
import { CopPipe } from '../../../shared/pipes/cop.pipe';

export type Period = 'Hoy' | 'Semana' | 'Mes';

/** Valores en miles de pesos. Datos simulados. */
const DATA: Record<Period, { labels: string[]; income: number[]; cost: number[] }> = {
  Hoy: {
    labels: ['8 a. m.', '10 a. m.', '12 m.', '2 p. m.', '4 p. m.', '6 p. m.', '8 p. m.'],
    income: [90, 180, 310, 240, 330, 420, 280],
    cost: [40, 40, 96, 60, 55, 70, 45],
  },
  Semana: {
    labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    income: [790, 1020, 675, 1235, 1510, 1640, 955],
    cost: [310, 280, 420, 360, 510, 470, 300],
  },
  Mes: {
    labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5'],
    income: [5400, 6900, 6100, 8300, 7600],
    cost: [2600, 2400, 3100, 2900, 2200],
  },
};

/** Curva suave que pasa por todos los puntos (coordenadas de 0 a 100). */
function smooth(points: { x: number; y: number }[]): string {
  return points.reduce((path, p, i) => {
    if (i === 0) return `M${p.x} ${p.y}`;
    const prev = points[i - 1];
    const mid = (prev.x + p.x) / 2;
    return `${path} C${mid} ${prev.y} ${mid} ${p.y} ${p.x} ${p.y}`;
  }, '');
}

@Component({
  selector: 'app-income-chart',
  imports: [CopPipe],
  template: `
    <section class="vx-glass box">
      <header>
        <h3>Ingresos frente a gastos</h3>
        <dl>
          <div class="in"><dt>Ingresos</dt><dd>{{ totals().income | cop }}</dd></div>
          <div class="out"><dt>Gastos</dt><dd>{{ totals().cost | cop }}</dd></div>
          <div class="net"><dt>Ganancia</dt><dd>{{ totals().income - totals().cost | cop }}</dd></div>
        </dl>
      </header>

      <div class="plot" (mouseleave)="active.set(null)">
        <div class="grid" aria-hidden="true">
          @for (tick of chart().ticks; track $index) { <span><small>{{ tick }}</small></span> }
        </div>

        <div class="area">
          @for (key of [period()]; track 'periodo-' + key) {
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="vx-in"><stop offset="0" stop-color="#00c6ff" /><stop offset="1" stop-color="#8a4dff" /></linearGradient>
                <linearGradient id="vx-out"><stop offset="0" stop-color="#ffb300" /><stop offset="1" stop-color="#ff3d8b" /></linearGradient>
                <linearGradient id="vx-in-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6cff" stop-opacity="0.45" /><stop offset="1" stop-color="#5b6cff" stop-opacity="0" /></linearGradient>
                <linearGradient id="vx-out-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a4d" stop-opacity="0.3" /><stop offset="1" stop-color="#ff6a4d" stop-opacity="0" /></linearGradient>
              </defs>
              <path [attr.d]="chart().incomePath + ' V100 H' + chart().points[0].x + 'Z'" fill="url(#vx-in-fill)" />
              <path [attr.d]="chart().costPath + ' V100 H' + chart().points[0].x + 'Z'" fill="url(#vx-out-fill)" />
              <path class="line" [attr.d]="chart().incomePath" stroke="url(#vx-in)" />
              <path class="line" [attr.d]="chart().costPath" stroke="url(#vx-out)" />
            </svg>
          }

          @for (p of chart().points; track p.label; let i = $index) {
            <button type="button" class="column" [class.on]="active() === i" [style.left.%]="p.x" [style.width.%]="chart().step"
              [attr.aria-label]="p.label + ': ingresos ' + (p.income | cop) + ', gastos ' + (p.cost | cop)"
              (mouseenter)="active.set(i)" (focus)="active.set(i)" (blur)="active.set(null)">
              <i class="dot in" [style.top.%]="p.incomeY"></i>
              <i class="dot out" [style.top.%]="p.costY"></i>
            </button>
          }

          @if (point(); as p) {
            <div class="tip" role="status" [style.left.%]="p.x" [class.left]="p.x > 70">
              <strong>{{ p.label }}</strong>
              <span class="in">{{ p.income | cop }}</span>
              <span class="out">{{ p.cost | cop }}</span>
            </div>
          }
        </div>

        <div class="axis" aria-hidden="true">
          @for (p of chart().points; track p.label) { <span [style.left.%]="p.x">{{ p.label }}</span> }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: flex; flex-direction: column; margin-bottom: 16px; min-height: 250px; }
    .box { display: flex; flex: 1; flex-direction: column; gap: 14px; min-height: 0; padding: 18px 22px 12px; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
    h3 { margin: 0; font-size: 17px; }
    dl { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
    dt { display: flex; align-items: center; gap: 6px; color: var(--vx-muted); font-size: 12px; }
    dt::before { content: ''; width: 9px; height: 9px; border-radius: 50%; background: var(--dot); }
    dd { margin: 2px 0 0; font: 700 18px Inter, system-ui, sans-serif; font-variant-numeric: tabular-nums; }
    .in { --dot: linear-gradient(135deg, #00c6ff, #8a4dff); }
    .out { --dot: linear-gradient(135deg, #ffb300, #ff3d8b); }
    .net { --dot: linear-gradient(135deg, #00e0a8, #b6f23a); }

    .plot { position: relative; flex: 1; min-height: 100px; padding: 0 0 22px 46px; }
    .grid { position: absolute; inset: 0 0 22px 0; display: flex; flex-direction: column; justify-content: space-between; }
    .grid span { position: relative; height: 0; margin-left: 46px; border-top: 1px dashed var(--vx-border); }
    small { position: absolute; right: calc(100% + 8px); top: -7px; color: var(--vx-muted); font-size: 11px; white-space: nowrap; }
    .area { position: absolute; inset: 0 0 22px 46px; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; animation: vx-draw 1.3s cubic-bezier(0.65, 0, 0.25, 1) backwards; }
    .line { fill: none; stroke-width: 3; stroke-linecap: round; vector-effect: non-scaling-stroke; }
    .column { position: absolute; top: 0; bottom: 0; padding: 0; border: 0; background: transparent; transform: translateX(-50%); cursor: crosshair; outline: none; }
    .column::before { content: ''; position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: var(--vx-muted); opacity: 0; transition: opacity 0.3s ease; }
    .column.on::before { opacity: 0.5; }
    .dot { position: absolute; left: 50%; width: 11px; height: 11px; border: 2px solid light-dark(#fff, #1c1c1e); border-radius: 50%; background: var(--dot); transform: translate(-50%, -50%) scale(0); transition: transform 0.35s cubic-bezier(0.34, 1.6, 0.5, 1); }
    .column.on .dot { transform: translate(-50%, -50%) scale(1.15); }
    .column:focus-visible::before { opacity: 1; background: var(--vx-primary); }
    .tip { position: absolute; top: 0; z-index: 2; display: flex; flex-direction: column; gap: 3px; margin-left: 12px; padding: 10px 14px; border: 1px solid light-dark(rgb(110 125 160 / 35%), rgb(255 255 255 / 18%)); border-radius: 14px; background: light-dark(rgb(255 255 255 / 55%), rgb(36 36 38 / 55%)); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); font-size: 13px; white-space: nowrap; pointer-events: none; animation: vx-tip 0.25s ease; }
    .tip.left { transform: translateX(calc(-100% - 24px)); }
    .tip span { display: flex; align-items: center; gap: 7px; font-variant-numeric: tabular-nums; }
    .tip span::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--dot); }
    .axis { position: absolute; right: 0; bottom: 0; left: 46px; height: 16px; color: var(--vx-muted); font-size: 11px; }
    .axis span { position: absolute; transform: translateX(-50%); white-space: nowrap; }

    @media (max-width: 599px) { :host { min-height: 320px; } .box { padding: 16px 14px 10px; } dd { font-size: 15px; } }
    @keyframes vx-tip { from { opacity: 0; } }
    @keyframes vx-draw { from { clip-path: inset(-10% 100% -10% 0); } to { clip-path: inset(-10% -2% -10% 0); } }
    @media (max-height: 760px) { .box { gap: 8px; padding: 12px 16px 8px; } dd { font-size: 15px; } }
    @media (prefers-reduced-motion: reduce) { svg { animation: none; } .dot { transition: none; } .tip { animation: none; } }
  `,
})
export class IncomeChart {
  readonly period = input<Period>('Semana');
  protected readonly active = signal<number | null>(null);

  protected readonly chart = computed(() => {
    const { labels, income, cost } = DATA[this.period()];
    const max = Math.ceil((Math.max(...income) * 1.15) / 100) * 100;
    const step = 100 / labels.length;
    const y = (value: number) => +(100 - (value / max) * 100).toFixed(2);
    const points = labels.map((label, i) => ({
      label,
      x: +(step * (i + 0.5)).toFixed(2),
      income: income[i] * 1000,
      cost: cost[i] * 1000,
      incomeY: y(income[i]),
      costY: y(cost[i]),
    }));
    const short = (v: number) => (v === 0 ? '0' : v >= 1000 ? `${+(v / 1000).toFixed(1)} M` : `${Math.round(v)} mil`);
    return {
      step,
      points,
      ticks: [1, 0.75, 0.5, 0.25, 0].map((f) => short(max * f)),
      incomePath: smooth(points.map((p) => ({ x: p.x, y: p.incomeY }))),
      costPath: smooth(points.map((p) => ({ x: p.x, y: p.costY }))),
    };
  });

  protected readonly point = computed(() => {
    const i = this.active();
    return i === null ? null : (this.chart().points[i] ?? null);
  });

  protected readonly totals = computed(() => ({
    income: this.chart().points.reduce((sum, p) => sum + p.income, 0),
    cost: this.chart().points.reduce((sum, p) => sum + p.cost, 0),
  }));
}
