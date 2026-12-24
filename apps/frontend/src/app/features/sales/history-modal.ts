import { Component, computed, inject, model, signal } from '@angular/core';
import { Access } from '../../core/access/access.service';
import { DemoStore } from '../../core/data/demo-store';
import { ToastService } from '../../core/notifications/toast.service';
import { Modal } from '../../shared/modal/modal';
import { CopPipe } from '../../shared/pipes/cop.pipe';

/**
 * Las ventas hechas en esta sesión, de la más reciente a la más antigua. Permite anular una:
 * el stock vuelve al inventario, las ventas del día bajan y, si fue fiada, la deuda se cancela.
 * Muestra solo las últimas para no necesitar scroll.
 */
@Component({
  selector: 'app-history-modal',
  imports: [Modal, CopPipe],
  template: `
    <app-modal [(open)]="open" title="Ventas de hoy" [subtitle]="subtitle()" icon="receipt" accent="var(--vx-good)" size="lg">
      @if (recent().length) {
        <ul class="list">
          @for (s of recent(); track s.id) {
            <li [class.voided]="s.voided">
              <span class="id">{{ s.id }}<small>{{ time(s.at) }}</small></span>
              <span class="what">{{ summary(s) }}<small>{{ s.customer }} · {{ s.method }}</small></span>
              <strong>{{ s.total | cop }}</strong>
              @if (s.voided) {
                <span class="tag">Anulada</span>
              } @else if (confirming() === s.id) {
                <span class="ask">
                  <button type="button" class="danger" (click)="cancelSale(s.id)">Sí, anular</button>
                  <button type="button" class="plain" (click)="confirming.set('')">No</button>
                </span>
              } @else if (access.can('sales.void')) {
                <button type="button" class="plain" (click)="confirming.set(s.id)">Anular</button>
              }
            </li>
          }
        </ul>
        @if (store.sales().length > recent().length) { <p class="more">Se muestran las {{ recent().length }} más recientes.</p> }
      } @else {
        <p class="empty">Todavía no hay ventas en esta sesión. Cuando cobres en el punto de venta, aparecerán aquí.</p>
      }
    </app-modal>
  `,
  styles: `
    .list { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: 92px minmax(0, 1fr) auto auto; align-items: center; gap: 14px; padding: 10px 14px; border: 1px solid var(--vx-border); border-radius: 14px; background: var(--vx-hover); font-size: 14px; transition: opacity 0.3s ease; }
    li.voided { opacity: 0.55; }
    li.voided strong { text-decoration: line-through; }
    small { display: block; color: var(--vx-muted); font-size: 12px; font-weight: 500; }
    .id { font-weight: 700; }
    .what { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
    strong { font-variant-numeric: tabular-nums; }
    .tag { padding: 3px 10px; border-radius: 99px; background: color-mix(in srgb, var(--vx-bad) 18%, transparent); color: var(--vx-bad); font-size: 12px; font-weight: 700; }
    .ask { display: inline-flex; gap: 6px; }
    button { min-height: 32px; padding: 0 12px; border-radius: 10px; font: 700 12px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease, transform 0.3s ease; }
    .plain { border: 1px solid var(--vx-border); background: transparent; color: var(--vx-text); }
    .plain:hover { border-color: var(--vx-primary); }
    .danger { border: 0; background: var(--vx-bad); color: #fff; }
    button:active { transform: scale(0.96); }
    button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .more, .empty { margin: 12px 0 0; color: var(--vx-muted); font-size: 13px; }
    .empty { padding: 28px 0; text-align: center; font-size: 14px; }
    @media (max-height: 700px) { li:nth-child(n + 4) { display: none; } li { padding: 7px 12px; } }
    @media (max-width: 599px) {
      li { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; }
      .id { grid-column: 1; }
      .what { grid-column: 1; grid-row: 2; }
      strong { grid-column: 2; grid-row: 1; }
      li > :last-child { grid-column: 2; grid-row: 2; }
    }
  `,
})
export class HistoryModal {
  readonly open = model(false);
  protected readonly store = inject(DemoStore);
  private readonly toast = inject(ToastService);
  protected readonly access = inject(Access);
  protected readonly confirming = signal('');

  protected readonly recent = computed(() => this.store.sales().slice(0, 5));
  protected readonly subtitle = computed(() => {
    const n = this.store.sales().filter((s) => !s.voided).length;
    return n === 1 ? '1 venta registrada en esta sesión' : `${n} ventas registradas en esta sesión`;
  });

  protected time(at: Date): string {
    return at.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  }

  protected summary(sale: { lines: readonly { name: string; qty: number }[] }): string {
    return sale.lines.map((l) => `${l.qty} × ${l.name}`).join(', ');
  }

  protected cancelSale(id: string): void {
    this.confirming.set('');
    if (this.store.voidSale(id)) this.toast.success(`Venta ${id} anulada: el stock volvió al inventario`);
  }
}
