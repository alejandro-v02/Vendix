import { Component, computed, inject, signal } from '@angular/core';
import { Purchase, PurchaseState } from '../../core/data/demo-data';
import { DemoStore } from '../../core/data/demo-store';
import { ToastService } from '../../core/notifications/toast.service';
import { SearchFocus } from '../../core/search/search-focus';
import { FormModal } from '../../shared/form-modal/form-modal';
import { FormSpec } from '../../shared/form-modal/form-types';
import { PURCHASE_FORM } from '../../shared/form-modal/forms';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { StatusPill } from '../../shared/status-pill/status-pill';

interface Column {
  title: string;
  state: PurchaseState;
  a: string;
  b: string;
  orders: Purchase[];
}

const COLUMNS: readonly Omit<Column, 'orders'>[] = [
  { title: 'Por confirmar', state: 'Por confirmar', a: 'var(--vx-warn)', b: 'var(--vx-bad)' },
  { title: 'En camino', state: 'En camino', a: 'var(--vx-primary)', b: 'var(--vx-cyan)' },
  { title: 'Recibidas', state: 'Recibida', a: 'var(--vx-good)', b: 'var(--vx-lime)' },
  { title: 'Anuladas', state: 'Anulada', a: 'var(--vx-muted)', b: 'var(--vx-border)' },
];

/**
 * Compras como tablero: cada columna es un estado de la orden. Solo se muestran las columnas que
 * tienen órdenes (más "Recibidas"), para quien compra sin pedidos ni proveedores formales.
 */
@Component({
  selector: 'app-purchases',
  imports: [FormModal, StatusPill, CopPipe],
  template: `
    <header class="vx-intro">
      <h2>Compras</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      @if (store.totalPayable() > 0) {
        <app-status-pill tone="warn">Por pagar {{ store.totalPayable() | cop }}</app-status-pill>
        <button type="button" class="ghost" (click)="openPayment(null)">Registrar pago</button>
      }
      <button type="button" class="vx-action" (click)="form.set(true)">Nueva compra</button>
    </header>

    <div class="board vx-stagger" [style.--n]="columns().length">
      @for (col of columns(); track col.title) {
        <section class="column" [style.--a]="col.a" [style.--b]="col.b">
          <header>
            <h3>{{ col.title }}</h3>
            <span class="count">{{ col.orders.length }}</span>
          </header>
          @if (!col.orders.length) { <p class="empty">Aquí aparecerán tus compras recibidas.</p> }
          @for (o of col.orders; track o.id) {
            <article class="vx-glass order" [class.void]="o.state === 'Anulada'" [class.vx-found]="found() === o.supplier + ' ' + o.id">
              <div class="row"><strong>{{ o.supplier }}</strong><small>{{ o.id }}{{ o.invoice ? ' · ' + o.invoice : '' }}</small></div>
              <p>{{ summary(o) }}</p>
              @if (o.note) { <p class="note">{{ o.note }}</p> }
              <div class="row"><span class="total">{{ o.total | cop }}</span><small>{{ o.date }}</small></div>
              @if (o.state !== 'Anulada') {
                <div class="row">
                  @if (o.total > o.paid) { <small class="due">Debes {{ o.total - o.paid | cop }}</small> } @else { <small class="settled">Pagada</small> }
                </div>
                <div class="actions">
                  @if (confirming() === o.id) {
                    <span class="ask">¿Anular esta compra?</span>
                    <button type="button" class="danger" (click)="cancel(o.id)">Sí, anular</button>
                    <button type="button" (click)="confirming.set(null)">No</button>
                  } @else {
                    @if (o.state !== 'Recibida') {
                      <button type="button" class="primary" (click)="advance(o)">{{ o.state === 'Por confirmar' ? 'Confirmar pedido' : 'Marcar recibida' }}</button>
                    }
                    @if (o.total > o.paid) { <button type="button" (click)="openPayment(o)">Pagar</button> }
                    <button type="button" (click)="confirming.set(o.id)">Anular</button>
                  }
                </div>
              }
            </article>
          }
        </section>
      }
    </div>
    <app-form-modal [(open)]="form" [spec]="spec" (submitted)="register($event.values, $event.lines)" />
    <app-form-modal [(open)]="payment" [spec]="paymentSpec()" (submitted)="pay($event.values)" />
  `,
  styles: `
    .board { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; align-items: start; }
    .column { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px dashed color-mix(in srgb, var(--a) 40%, transparent); border-radius: 22px; }
    .column > header { display: flex; align-items: center; justify-content: space-between; padding: 0 4px 6px; border-bottom: 3px solid; border-image: linear-gradient(90deg, var(--a), var(--b)) 1; }
    h3 { margin: 0; font-size: 15px; }
    .count { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(135deg, var(--a), var(--b)); color: #fff; font-size: 13px; font-weight: 800; }
    .order { display: flex; flex-direction: column; gap: 6px; padding: 14px; border-radius: 16px; transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease, opacity 0.3s ease; }
    .order:hover { transform: translateY(-3px) rotate(-0.6deg); border-color: var(--a); }
    .order.void { opacity: 0.6; }
    .order.void strong, .order.void .total { text-decoration: line-through; }
    .row { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; }
    p { margin: 0; color: var(--vx-muted); font-size: 13px; }
    .note { font-style: italic; }
    .empty { padding: 18px 8px; text-align: center; }
    small { color: var(--vx-muted); font-size: 12px; }
    .due { color: var(--vx-warn); font-weight: 700; }
    .settled { color: var(--vx-good); font-weight: 700; }
    .total { font: 700 17px Inter, system-ui, sans-serif; }
    .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; }
    .actions button, .ghost { min-height: 32px; padding: 0 12px; border: 1px solid var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-text); font: 600 12px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease, background 0.3s ease, color 0.3s ease; }
    .ghost { min-height: 42px; padding: 0 18px; border-radius: 12px; font-size: 14px; font-weight: 700; }
    .actions button:hover, .ghost:hover { border-color: var(--vx-primary); color: var(--vx-primary); }
    .actions .primary { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .actions .primary:hover { color: #fff; filter: brightness(1.1); }
    .actions .danger { border-color: var(--vx-bad); color: var(--vx-bad); }
    .actions .danger:hover { background: color-mix(in srgb, var(--vx-bad) 14%, transparent); color: var(--vx-bad); border-color: var(--vx-bad); }
    .ask { flex: 1 0 100%; color: var(--vx-muted); font-size: 12px; }
    button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }

    @media (min-width: 900px) {
      .vx-intro { flex: none; }
      .board { flex: 1; min-height: 0; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); grid-template-rows: minmax(0, 1fr); align-items: stretch; }
      .column { min-height: 0; overflow: auto; }
      .order { flex: none; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .order { gap: 3px; padding: 10px 12px; }
    }
  `,
})
export class Purchases {
  protected readonly store = inject(DemoStore);
  private readonly toast = inject(ToastService);
  protected readonly form = signal(false);
  protected readonly payment = signal(false);
  protected readonly spec = PURCHASE_FORM;
  protected readonly found = inject(SearchFocus).found('/compras');
  /** Orden que se está por anular, a la espera de confirmar. */
  protected readonly confirming = signal<string | null>(null);
  private readonly payTarget = signal<string | null>(null);

  /** Columnas con órdenes; "Recibidas" siempre está para que un negocio nuevo vea dónde caen sus compras. */
  protected readonly columns = computed<Column[]>(() =>
    COLUMNS.map((c) => ({ ...c, orders: this.store.purchases().filter((p) => p.state === c.state) })).filter(
      (c) => c.orders.length > 0 || c.state === 'Recibida',
    ),
  );

  protected readonly paymentSpec = computed<FormSpec>(() => {
    const label = (p: Purchase) => `${p.supplier} · ${p.id} (debes $ ${(p.total - p.paid).toLocaleString('es-CO')})`;
    const options = this.store.payables().map(label);
    const target = this.store.payables().find((p) => p.id === this.payTarget());
    return {
      title: 'Registrar pago a proveedor',
      subtitle: 'Paga una parte o todo lo que debes. Si cubres el saldo, la compra queda pagada.',
      icon: 'wallet',
      accent: 'var(--vx-good)',
      submitLabel: 'Registrar pago',
      success: 'Pago registrado',
      fields: [
        { key: 'order', label: 'Compra', kind: 'select', required: true, options, initial: target ? label(target) : options[0], wide: true },
        { key: 'amount', label: 'Valor del pago', kind: 'money', required: true, positive: true, placeholder: '50000', hint: 'Si pasa de lo que debes, se toma solo el saldo.' },
        { key: 'method', label: 'Medio de pago', kind: 'select', options: ['Efectivo', 'Transferencia', 'Tarjeta'] },
      ],
    };
  });

  protected summary(o: Purchase): string {
    const shown = o.lines.slice(0, 2).map((l) => `${l.qty} ${l.product.toLowerCase()}`).join(', ');
    return o.lines.length > 2 ? `${shown} y ${o.lines.length - 2} más` : shown;
  }

  protected openPayment(order: Purchase | null): void {
    this.payTarget.set(order?.id ?? null);
    this.payment.set(true);
  }

  protected register(values: Record<string, string>, lines: { product: string; qty: number; cost: number }[]): void {
    const { warnings } = this.store.addPurchase(values, lines);
    this.warn(warnings);
  }

  protected advance(order: Purchase): void {
    this.warn(this.store.advancePurchase(order.id));
    this.toast.success(order.state === 'Por confirmar' ? 'Pedido confirmado: va en camino' : 'Compra recibida: el stock subió');
  }

  protected cancel(id: string): void {
    this.confirming.set(null);
    const result = this.store.voidPurchase(id);
    if (result.ok) this.toast.success('Compra anulada');
    else this.toast.error(result.reason ?? 'No se pudo anular la compra');
  }

  protected pay(values: Record<string, string>): void {
    const id = values['order']?.split(' · ')[1]?.split(' ')[0];
    if (!id) return;
    const left = this.store.payPurchase(id, Number(values['amount']) || 0);
    if (left === 0) this.toast.info(`${id} quedó pagada por completo`);
  }

  private warn(messages: string[]): void {
    for (const m of messages.slice(0, 2)) this.toast.info(m);
  }
}
