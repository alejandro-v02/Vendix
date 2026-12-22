import { Component, inject, signal } from '@angular/core';
import { SearchFocus } from '../../core/search/search-focus';
import { StatusPill } from '../../shared/status-pill/status-pill';
import { FormModal } from '../../shared/form-modal/form-modal';
import { PURCHASE_FORM } from '../../shared/form-modal/forms';
import { DemoStore } from '../../core/data/demo-store';

/** Compras como tablero: cada columna es un estado de la orden. Datos simulados. */
@Component({
  selector: 'app-purchases',
  imports: [FormModal, StatusPill],
  template: `
    <header class="vx-intro">
      <h2>Compras</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      <button type="button" class="vx-action" (click)="form.set(true)">Nueva compra</button>
    </header>

    <div class="board vx-stagger">
      @for (col of columns(); track col.title) {
        <section class="column" [style.--a]="col.a" [style.--b]="col.b">
          <header>
            <h3>{{ col.title }}</h3>
            <span class="count">{{ col.orders.length }}</span>
          </header>
          @if (!col.orders.length) { <p class="empty">Nada por aquí todavía.</p> }
          @for (o of col.orders; track o.id) {
            <article class="vx-glass order" [class.vx-found]="found() === o.supplier + ' ' + o.id">
              <div class="row"><strong>{{ o.supplier }}</strong><small>{{ o.id }}</small></div>
              <p>{{ o.items }}</p>
              <div class="row"><span class="total">{{ o.total }}</span><small>{{ o.date }}</small></div>
            </article>
          }
        </section>
      }
    </div>
    <app-form-modal [(open)]="form" [spec]="spec" (submitted)="store.addPurchase($event.values, $event.lines)" />
  `,
  styles: `
    .board { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; align-items: start; }
    .column { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px dashed color-mix(in srgb, var(--a) 40%, transparent); border-radius: 22px; }
    .column > header { display: flex; align-items: center; justify-content: space-between; padding: 0 4px 6px; border-bottom: 3px solid; border-image: linear-gradient(90deg, var(--a), var(--b)) 1; }
    h3 { margin: 0; font-size: 15px; }
    .count { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(135deg, var(--a), var(--b)); color: #fff; font-size: 13px; font-weight: 800; }
    .order { display: flex; flex-direction: column; gap: 8px; padding: 14px; border-radius: 16px; transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease; }
    .order:hover { transform: translateY(-3px) rotate(-0.6deg); border-color: var(--a); }
    .row { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
    p { margin: 0; color: var(--vx-muted); font-size: 13px; }
    .empty { padding: 18px 8px; text-align: center; }
    small { color: var(--vx-muted); font-size: 12px; }
    .total { font: 700 17px Inter, system-ui, sans-serif; }

    @media (min-width: 900px) {
      .vx-intro { flex: none; }
      .board { flex: 1; min-height: 0; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: minmax(0, 1fr); align-items: stretch; }
      .column { min-height: 0; overflow: auto; }
      .order { flex: 1; justify-content: center; max-height: 180px; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .order { gap: 4px; padding: 10px 12px; }
    }
  `,
})
export class Purchases {
  protected readonly store = inject(DemoStore);
  protected readonly form = signal(false);
  protected readonly spec = PURCHASE_FORM;
  protected readonly columns = this.store.purchases;
  protected readonly found = inject(SearchFocus).found('/compras');
}
