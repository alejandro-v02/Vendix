import { Component, inject, signal } from '@angular/core';
import { SearchFocus } from '../../core/search/search-focus';
import { Card } from '../../shared/card/card';
import { StatusPill } from '../../shared/status-pill/status-pill';
import { FormModal } from '../../shared/form-modal/form-modal';
import { EXPENSE_FORM } from '../../shared/form-modal/forms';
import { DemoStore } from '../../core/data/demo-store';

/** Gastos: dona por categoría y línea de tiempo de movimientos. Datos simulados. */
@Component({
  selector: 'app-expenses',
  imports: [FormModal, Card, StatusPill],
  template: `
    <header class="vx-intro">
      <h2>Gastos del negocio</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      <button type="button" class="vx-action" (click)="form.set(true)">Registrar gasto</button>
    </header>

    <div class="layout vx-stagger">
      <app-card style="--accent: var(--vx-warn)" heading="En qué se va la plata" subtitle="Diciembre">
        <div class="donut" role="img" aria-label="Arriendo 52 %, servicios 22 %, mercadeo 16 %, otros 10 %">
          <div class="hole"><strong>$ 2.310.000</strong><small>este mes</small></div>
        </div>
        <ul class="legend">
          @for (c of categories; track c.name) {
            <li><i [style.background]="c.color"></i><span>{{ c.name }}</span><strong>{{ c.pct }} %</strong></li>
          }
        </ul>
      </app-card>

      <app-card style="--accent: var(--vx-bad)" heading="Movimientos" subtitle="Los más recientes">
        <ol class="timeline">
          @for (m of moves(); track m.title) {
            <li [class.vx-found]="found() === m.title" [style.--a]="m.color">
              <div>
                <strong>{{ m.title }}</strong>
                <small>{{ m.date }} · {{ m.category }}</small>
              </div>
              <div class="end">
                <span>{{ m.value }}</span>
                <app-status-pill [tone]="m.tone">{{ m.state }}</app-status-pill>
              </div>
            </li>
          }
        </ol>
      </app-card>
    </div>
    <app-form-modal [(open)]="form" [spec]="spec" (submitted)="store.addExpense($event.values)" />
  `,
  styles: `
    .layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; align-items: start; }
    .donut { position: relative; display: grid; place-items: center; width: 220px; height: 220px; margin: 6px auto 20px; border-radius: 50%; }
    /* El anillo se dibuja aparte: así el barrido no tapa la cifra del centro. */
    .donut::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#ffb300 0, #ff5a36 52%, #00c6ff 52%, #2f6bff 74%, #ff3d8b 74%, #8a4dff 90%, #b6f23a 90%, #00e0a8 100%); -webkit-mask-image: conic-gradient(#000 var(--vx-sweep), transparent 0); mask-image: conic-gradient(#000 var(--vx-sweep), transparent 0); animation: vx-sweep 1.4s cubic-bezier(0.65, 0, 0.25, 1) 0.2s backwards; }
    .hole { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 158px; height: 158px; border-radius: 50%; background: light-dark(#fff, #1c1c1e); }
    .hole > * { animation: vx-hole 0.6s ease 0.5s backwards; }
    .hole strong { font: 700 20px Inter, system-ui, sans-serif; }
    small { color: var(--vx-muted); font-size: 12px; }
    ul, ol { margin: 0; padding: 0; list-style: none; }
    .legend { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; font-size: 13px; }
    .legend li { display: flex; align-items: center; gap: 8px; }
    .legend strong { margin-left: auto; }
    i { width: 10px; height: 10px; border-radius: 50%; }
    .timeline li { position: relative; display: flex; justify-content: space-between; gap: 12px; padding: 0 0 22px 26px; }
    .timeline li::before { content: ''; position: absolute; top: 4px; left: 0; width: 12px; height: 12px; border-radius: 50%; background: var(--a); }
    .timeline li::after { content: ''; position: absolute; top: 20px; bottom: 2px; left: 5px; width: 2px; background: linear-gradient(var(--a), transparent); }
    .timeline li:last-child { padding-bottom: 0; }
    .timeline li:last-child::after { display: none; }
    .timeline div { display: flex; flex-direction: column; gap: 4px; }
    .end { align-items: flex-end; font-weight: 700; }
    @keyframes vx-sweep { from { --vx-sweep: 0%; } }
    @keyframes vx-hole { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .donut::before, .hole > * { animation: none; } }

    @media (min-width: 900px) {
      .vx-intro { flex: none; }
      .layout { min-height: 0; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: stretch; }
      .donut { width: clamp(150px, 34vh, 260px); height: auto; aspect-ratio: 1; }
      .hole { width: 72%; height: 72%; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .donut { margin-block: 0 10px; }
      .timeline li { padding-bottom: 14px; }
    }
  `,
})
export class Expenses {
  protected readonly store = inject(DemoStore);
  protected readonly form = signal(false);
  protected readonly spec = EXPENSE_FORM;
  protected readonly categories = [
    { name: 'Arriendo', pct: 52, color: 'linear-gradient(135deg, #ffb300, #ff5a36)' },
    { name: 'Servicios', pct: 22, color: 'linear-gradient(135deg, #00c6ff, #2f6bff)' },
    { name: 'Mercadeo', pct: 16, color: 'linear-gradient(135deg, #ff3d8b, #8a4dff)' },
    { name: 'Otros', pct: 10, color: 'linear-gradient(135deg, #b6f23a, #00e0a8)' },
  ];

  protected readonly moves = this.store.expenses;
  protected readonly found = inject(SearchFocus).found('/gastos');
}
