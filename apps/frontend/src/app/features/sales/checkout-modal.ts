import { Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { COUNTER_CUSTOMER, DemoStore } from '../../core/data/demo-store';
import { ToastService } from '../../core/notifications/toast.service';
import { Icon } from '../../shared/icon/icon';
import { Modal } from '../../shared/modal/modal';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { Select } from '../../shared/select/select';

export interface CheckoutLine {
  name: string;
  qty: number;
  price: number;
}

const METHODS = ['Efectivo', 'Tarjeta', 'Nequi', 'Fiado'] as const;
type Method = (typeof METHODS)[number];
const isMethod = (value: string): value is Method => (METHODS as readonly string[]).includes(value);

/**
 * Cobro de una venta: método de pago, cambio, cliente y recibo. Es la vista previa de cómo
 * cobrará el punto de venta; todavía no descuenta stock ni guarda la venta.
 */
@Component({
  selector: 'app-checkout-modal',
  imports: [Modal, Select, Icon, CopPipe],
  template: `
    <app-modal [(open)]="open" [title]="done() ? 'Venta registrada' : 'Cobrar'" [subtitle]="done() ? undefined : lines().length + (lines().length === 1 ? ' producto en la venta' : ' productos en la venta')" icon="cart" accent="var(--vx-primary)" size="lg" [badge]="done() ? undefined : 'Vista previa'">
      @if (done()) {
        <div class="done" role="status">
          <span class="check"><app-icon name="check" [size]="34" /></span>
          <strong class="big">{{ paid().total | cop }}</strong>
          <p>Pagado con {{ method().toLowerCase() }}@if (method() === 'Efectivo' && paid().change > 0) { · cambio {{ paid().change | cop }} }@if (method() === 'Fiado') { · queda por cobrar a {{ paid().customer }} }</p>
          <p class="muted">Recibo: {{ receipt() === 'No enviar' ? 'sin enviar' : receipt().toLowerCase() }}.</p>
        </div>
      } @else {
        <div class="cols"><div class="col">
        <div class="total"><span>Total a cobrar</span><strong>{{ total() | cop }}</strong></div>

        <span class="label" id="co-method">Método de pago</span>
        <div class="choices" role="radiogroup" aria-labelledby="co-method">
          @for (m of methods; track m) {
            <button type="button" role="radio" [attr.aria-checked]="method() === m" [class.on]="method() === m" (click)="method.set(m); error.set('')">{{ m }}</button>
          }
        </div>

        <div class="panel">
          @switch (method()) {
            @case ('Efectivo') {
              <label class="label" for="co-cash">Efectivo recibido</label>
              <div class="money"><span aria-hidden="true">$</span><input id="co-cash" type="number" min="0" inputmode="numeric" [value]="cash() || ''" placeholder="0" (input)="cash.set(+$any($event.target).value || 0)" /></div>
              <div class="quick">
                <button type="button" (click)="cash.set(total())">Exacto</button>
                @for (b of bills(); track b) { <button type="button" (click)="cash.set(b)">{{ b | cop }}</button> }
              </div>
              <div class="change" [class.short]="cash() > 0 && cash() < total()">
                <span>{{ cash() > 0 && cash() < total() ? 'Faltan' : 'Cambio' }}</span>
                <strong>{{ (cash() > 0 && cash() < total() ? total() - cash() : change()) | cop }}</strong>
              </div>
            }
            @case ('Tarjeta') {
              <app-select label="Tipo de tarjeta" [options]="['Débito', 'Crédito']" [(value)]="cardType" />
              <label class="label" for="co-ref">N.º de aprobación del datáfono (opcional)</label>
              <input id="co-ref" type="text" placeholder="Ej. 048213" [value]="reference()" (input)="reference.set($any($event.target).value)" />
              <small>Cobras en el datáfono y aquí solo anotas la aprobación. Nunca guardamos datos de la tarjeta.</small>
            }
            @case ('Nequi') {
              <label class="label" for="co-ref">Referencia o celular que pagó</label>
              <input id="co-ref" type="text" placeholder="Ej. 300 123 4567" [value]="reference()" (input)="reference.set($any($event.target).value)" />
              <small>Confirma en tu app de Nequi que el pago llegó antes de cerrar la venta.</small>
            }
            @case ('Fiado') {
              <small>El cliente se lo lleva hoy y queda como "Por cobrar" hasta que abone. Debes elegir un cliente registrado.</small>
            }
          }
        </div>

        </div><div class="col">
        <app-select label="Cliente" [options]="store.customerNames()" [(value)]="customer" />
        <span class="label" id="co-receipt">Enviar recibo</span>
        <div class="choices" role="radiogroup" aria-labelledby="co-receipt">
          @for (r of receipts; track r) {
            <button type="button" role="radio" [attr.aria-checked]="receipt() === r" [class.on]="receipt() === r" (click)="receipt.set(r)">{{ r }}</button>
          }
        </div>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <div class="items" aria-label="Resumen de la venta">
          <span class="label">Resumen</span>
          @for (l of lines(); track l.name) {
            <div class="item"><span>{{ l.qty }} × {{ l.name }}</span><span>{{ l.qty * l.price | cop }}</span></div>
          }
        </div>
        </div></div>
      }
      <ng-container modal-footer>
        @if (done()) {
          <button type="button" class="primary" (click)="open.set(false)">Nueva venta</button>
        } @else {
          <button type="button" class="ghost" (click)="open.set(false)">Cancelar</button>
          <button type="button" class="primary" (click)="confirm()">Confirmar cobro</button>
        }
      </ng-container>
    </app-modal>
  `,
  styles: `
    .cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 24px; align-items: start; }
    .col { display: flex; flex-direction: column; min-width: 0; }
    .items { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border: 1px solid var(--vx-border); border-radius: 14px; font-size: 13px; }
    .items .label { margin: 0 0 2px; }
    .item { display: flex; justify-content: space-between; gap: 12px; }
    .item span:last-child { color: var(--vx-muted); font-variant-numeric: tabular-nums; }
    .total { display: flex; align-items: baseline; justify-content: space-between; padding: 14px 16px; margin: 4px 0 14px; border-radius: 16px; background: linear-gradient(120deg, color-mix(in srgb, var(--vx-primary) 18%, transparent), color-mix(in srgb, var(--vx-violet) 16%, transparent)); }
    .total span { color: var(--vx-muted); font-weight: 600; }
    .total strong { font-size: 28px; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
    .label { display: block; margin: 0 0 6px; color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    .choices { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .choices button { min-height: 38px; padding: 0 16px; border: 1px solid var(--vx-border); border-radius: 99px; background: transparent; color: var(--vx-text); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: background 0.3s ease, border-color 0.3s ease, color 0.3s ease; }
    .choices button:hover { border-color: #6b5cff; }
    .choices button.on { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .panel { display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px; padding: 12px 14px; border: 1px solid var(--vx-border); border-radius: 16px; background: var(--vx-hover); }
    input { box-sizing: border-box; width: 100%; min-height: 44px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-text); font: inherit; font-weight: 500; transition: border-color 0.3s ease; }
    input:hover, input:focus { border-color: #6b5cff; outline: none; }
    .money { position: relative; }
    .money > span { position: absolute; top: 50%; left: 14px; transform: translateY(-50%); color: var(--vx-muted); font-weight: 600; }
    .money input { padding-left: 28px; font-size: 18px; font-weight: 700; }
    .quick { display: flex; flex-wrap: wrap; gap: 8px; }
    .quick button { padding: 7px 12px; border: 1px solid var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-text); font: 600 12px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease, background 0.3s ease; }
    .quick button:hover { border-color: var(--vx-primary); background: var(--vx-hover); }
    .change { display: flex; align-items: baseline; justify-content: space-between; padding-top: 10px; border-top: 1px dashed var(--vx-border); color: var(--vx-good); }
    .change strong { font-size: 22px; font-variant-numeric: tabular-nums; }
    .change.short { color: var(--vx-bad); }
    small { color: var(--vx-muted); font-size: 12px; line-height: 1.45; }
    .error { margin: 0 0 8px; color: var(--vx-bad); font-size: 13px; font-weight: 600; }
    .done { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 0 10px; text-align: center; }
    .done p { margin: 0; color: var(--vx-muted); font-size: 14px; }
    .done .muted { font-size: 13px; }
    .check { display: grid; place-items: center; width: 72px; height: 72px; margin-bottom: 8px; border-radius: 50%; color: #fff; background: linear-gradient(135deg, var(--vx-good), var(--vx-lime)); animation: pop 0.6s cubic-bezier(0.34, 1.5, 0.5, 1) backwards; }
    .big { font-size: 34px; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
    @keyframes pop { from { transform: scale(0.4); opacity: 0; } }
    .ghost, .primary { min-height: 44px; padding: 0 22px; border-radius: 12px; font: 700 14px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.3s ease; }
    .ghost { border: 1px solid var(--vx-border); background: transparent; color: var(--vx-text); }
    .ghost:hover { border-color: var(--vx-primary); }
    .primary { border: 0; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .primary:hover { transform: translateY(-2px); }
    .primary:active, .ghost:active { transform: scale(0.97); }
    :is(.ghost, .primary, .choices button, .quick button):focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    app-select { margin-bottom: 14px; }
    @media (max-width: 760px) { .cols { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 599px) { .items { display: none; } .total strong { font-size: 24px; } .total { margin-bottom: 10px; } .panel { padding: 10px 12px; } }
    @media (max-height: 760px) { .items { display: none; } }
    @media (max-height: 700px), (max-width: 599px) {
      .total { padding: 8px 14px; margin-bottom: 8px; }
      .total strong { font-size: 22px; }
      .choices { margin-bottom: 8px; }
      .choices button { min-height: 32px; padding: 0 12px; }
      .panel { gap: 6px; margin-bottom: 8px; padding: 8px 12px; }
      .panel small, .quick button:not(:first-child) { display: none; }
      .money input { min-height: 38px; font-size: 16px; }
      input { min-height: 38px; }
      .change strong { font-size: 18px; }
      app-select { margin-bottom: 8px; }
      .label { margin-bottom: 4px; font-size: 12px; }
    }
    @media (max-height: 680px) {
      #co-method, #co-receipt, .quick { display: none; }
      .total { margin-bottom: 6px; padding: 6px 12px; }
      .total strong { font-size: 20px; }
      .choices button { min-height: 30px; padding: 0 10px; }
      .panel { padding: 6px 10px; margin-bottom: 6px; }
      input, .money input { min-height: 34px; }
    }
    @media (prefers-reduced-motion: reduce) { .check { animation: none; } .primary, .ghost, .choices button { transition: none; } }
  `,
})
export class CheckoutModal {
  readonly open = model(false);
  readonly lines = input.required<readonly CheckoutLine[]>();
  /** Método con el que arranca el cobro (el elegido en el punto de venta). */
  readonly initialMethod = input('Efectivo');
  readonly sold = output<{ method: string; customer: string }>();

  protected readonly methods = METHODS;
  protected readonly store = inject(DemoStore);
  protected readonly receipts = ['Imprimir', 'WhatsApp', 'Correo', 'No enviar'];
  protected readonly method = signal<Method>('Efectivo');
  protected readonly cash = signal(0);
  protected readonly cardType = signal('Débito');
  protected readonly reference = signal('');
  protected readonly customer = signal<string>(COUNTER_CUSTOMER);
  protected readonly paid = signal({ total: 0, change: 0, customer: COUNTER_CUSTOMER });
  protected readonly receipt = signal('Imprimir');
  protected readonly error = signal('');
  protected readonly done = signal(false);

  protected readonly total = computed(() => this.lines().reduce((sum, l) => sum + l.qty * l.price, 0));
  protected readonly change = computed(() => Math.max(0, this.cash() - this.total()));
  /** Billetes redondos que cubren el total, para no teclear el monto. */
  protected readonly bills = computed(() => {
    const total = this.total();
    return [20000, 50000, 100000, 200000].filter((b) => b >= total).slice(0, 3);
  });
  private readonly toast = inject(ToastService);

  constructor() {
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        const initial = this.initialMethod();
        this.method.set(isMethod(initial) ? initial : 'Efectivo');
        this.cash.set(0);
        this.reference.set('');
        this.customer.set(COUNTER_CUSTOMER);
        this.receipt.set('Imprimir');
        this.error.set('');
        this.done.set(false);
      });
    });
  }

  protected confirm(): void {
    if (this.method() === 'Efectivo' && this.cash() < this.total()) {
      this.error.set('El efectivo recibido no alcanza para cubrir el total.');
      return;
    }
    if (this.method() === 'Fiado' && this.customer() === COUNTER_CUSTOMER) {
      this.error.set('Para fiar debes elegir un cliente registrado.');
      return;
    }
    this.error.set('');
    this.paid.set({ total: this.total(), change: this.change(), customer: this.customer() });
    this.sold.emit({ method: this.method(), customer: this.customer() });
    this.done.set(true);
    this.toast.success('Venta registrada');
  }
}
