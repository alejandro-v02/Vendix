import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { POS_PRODUCTS } from '../../core/data/demo-data';
import { DemoStore, SaleLine } from '../../core/data/demo-store';
import { ToastService } from '../../core/notifications/toast.service';
import { injectFound } from '../../core/search/search-focus';
import { injectFittedGrid } from '../../core/layout/page-size';
import { CheckoutModal } from './checkout-modal';
import { HistoryModal } from './history-modal';
import { Icon, IconName } from '../../shared/icon/icon';
import { Pager } from '../../shared/pager/pager';
import { Card } from '../../shared/card/card';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { StatusPill } from '../../shared/status-pill/status-pill';

const GROUPS = ['Todo', 'Ropa', 'Calzado', 'Accesorios'] as const;
const CALZADO = ['sneaker', 'shoe', 'boot', 'heel', 'sandal'];
const ROPA = ['shirt', 'blouse', 'shirt-collar', 'pants', 'shorts', 'jacket', 'hoodie', 'dress', 'swimsuit', 'socks'];
const groupOf = (icon: string): 'Ropa' | 'Calzado' | 'Accesorios' => (CALZADO.includes(icon) ? 'Calzado' : ROPA.includes(icon) ? 'Ropa' : 'Accesorios');

interface PosProduct {
  icon: IconName;
  name: string;
  price: number;
  accent: string;
}

/** Punto de venta con datos de ejemplo mientras llega el módulo real de ventas. */
@Component({
  selector: 'app-sales',
  imports: [CheckoutModal, HistoryModal, Icon, Pager, Card, CopPipe, StatusPill],
  template: `
    <header class="intro">
      <h2>Vende en segundos</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      <button type="button" class="history" (click)="history.set(true)">Ventas de hoy</button>
    </header>

    <div class="layout">
      <div class="shelf">
      <div class="bar">
        <input type="search" class="find" placeholder="Buscar producto…" aria-label="Buscar producto" [value]="query()" (input)="query.set($any($event.target).value); page.set(0)" />
        <div class="chips" role="group" aria-label="Categoría">
          @for (g of groups; track g) {
            <button type="button" [class.on]="group() === g" [attr.aria-pressed]="group() === g" (click)="group.set(g); page.set(0)">{{ g }}</button>
          }
        </div>
      </div>
      <div class="catalog vx-stagger" [style.--cols]="grid().cols" [style.--rows]="grid().rows">
        @for (p of rows(); track p.name) {
          <button type="button" class="product vx-glass" [class.vx-found]="found() === p.name" [class.out]="stock(p.name) === 0" [style.--accent]="p.accent" [attr.aria-label]="'Agregar ' + p.name" (click)="add(p)">
            <span class="chip" aria-hidden="true">
              <app-icon [name]="p.icon" [size]="26" [stroke]="1.7" />
              @if (inCart(p.name); as n) { <span class="qty">{{ n }}</span> }
            </span>
            <span class="info">
              <span class="pname">{{ p.name }}</span>
              <span class="price">{{ p.price | cop }}</span>
            </span>
            @if (stock(p.name) === 0) { <span class="flag bad">Agotado</span> }
            @else if (stock(p.name) !== undefined && stock(p.name)! <= 4) { <span class="flag">Quedan {{ stock(p.name) }}</span> }
          </button>
        } @empty {
          <p class="none">No hay productos que coincidan.</p>
        }
      </div>
      <app-pager [page]="current()" [pages]="pages()" (pageChange)="page.set($event)" />
      </div>

      <app-card style="--accent: var(--vx-good)" heading="Venta actual" [subtitle]="count() === 1 ? '1 artículo' : count() + ' artículos'">
        <ul class="cart">
          @for (line of cart(); track line.name) {
            <li>
              <span class="who">{{ line.name }}<small>{{ line.price | cop }} c/u</small></span>
              <span class="step">
                <button type="button" [attr.aria-label]="'Quitar una ' + line.name" (click)="change(line.name, -1)">−</button>
                <b>{{ line.qty }}</b>
                <button type="button" [attr.aria-label]="'Agregar una ' + line.name" (click)="change(line.name, 1)">+</button>
              </span>
              <span class="sub">{{ line.qty * line.price | cop }}</span>
            </li>
          } @empty {
            <li class="empty">Toca un producto para empezar la venta.</li>
          }
        </ul>
        <div class="total"><span>Total</span><strong>{{ total() | cop }}</strong></div>
        <div class="pay">
          @for (m of methods; track m) {
            <button type="button" class="method" [class.active]="method() === m" (click)="method.set(m)">{{ m }}</button>
          }
        </div>
        <button type="button" class="charge" [disabled]="!cart().length" (click)="checkout.set(true)" [attr.aria-label]="'Cobrar ' + (total() | cop)"><span class="label">Cobrar</span><span class="amt" aria-hidden="true">{{ total() | cop }}</span></button>
      </app-card>
    </div>
    <app-history-modal [(open)]="history" />
    <app-checkout-modal [(open)]="checkout" [lines]="cart()" [initialMethod]="method()" (sold)="complete($event)" />
  `,
  styles: `
    .intro { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 24px; }
    .history { margin-left: auto; min-height: 38px; padding: 0 16px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-text); font: 700 13px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease; }
    .history:hover { border-color: var(--vx-primary); }
    .history:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .layout { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
    @media (min-width: 1100px) { .layout { grid-template-columns: 1fr 340px; } }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .find { flex: 1 1 180px; max-width: 360px; min-width: 0; min-height: 38px; padding: 0 16px; border: 1px solid var(--vx-border); border-radius: 99px; background: var(--vx-hover); color: var(--vx-text); font: inherit; font-size: 13px; transition: border-color 0.3s ease; }
    .find:focus { border-color: var(--vx-primary); outline: none; }
    .chips { display: flex; gap: 6px; }
    .chips button { min-height: 34px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 99px; background: transparent; color: var(--vx-muted); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: background 0.3s ease, border-color 0.3s ease, color 0.3s ease; }
    .chips button:hover { border-color: #6b5cff; color: var(--vx-text); }
    .chips button.on { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .chips button:focus-visible, .find:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .catalog { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); grid-auto-rows: 78px; gap: 10px; min-height: 0; }
    .none { grid-column: 1 / -1; margin: 24px 0; color: var(--vx-muted); text-align: center; font-size: 14px; }
    .product { position: relative; display: flex; align-items: center; gap: 12px; min-width: 0; min-height: 0; padding: 10px 12px; border-radius: 16px; color: inherit; font: inherit; text-align: left; cursor: pointer; border-color: color-mix(in srgb, var(--accent) 28%, var(--vx-border)); transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease; }
    .product:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--accent) 70%, transparent); }
    .product::after { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; box-shadow: 0 14px 26px -18px color-mix(in srgb, var(--accent) 65%, transparent); opacity: 0; transition: opacity 0.4s ease; pointer-events: none; }
    .product:hover::after { opacity: 1; }
    .product:active { transform: scale(0.98); transition-duration: 0.12s; }
    .product:focus-visible, .method:focus-visible, .charge:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .chip { position: relative; flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); transition: transform 0.4s cubic-bezier(0.34, 1.4, 0.5, 1); }
    .product:hover .chip { transform: scale(1.08); }
    .info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .pname { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; font-weight: 600; line-height: 1.25; }
    .price { color: var(--vx-muted); font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .product.out { opacity: 0.55; }
    .flag { position: absolute; top: 6px; right: 8px; padding: 1px 7px; border-radius: 99px; background: color-mix(in srgb, var(--vx-warn) 20%, transparent); color: light-dark(color-mix(in srgb, var(--vx-warn) 60%, #000), var(--vx-warn)); font-size: 10px; font-weight: 700; }
    .flag.bad { background: color-mix(in srgb, var(--vx-bad) 20%, transparent); color: light-dark(color-mix(in srgb, var(--vx-bad) 60%, #000), var(--vx-bad)); }
    .qty { position: absolute; top: -6px; left: -6px; display: grid; place-items: center; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 99px; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; font-size: 11px; font-weight: 800; animation: pop 0.35s cubic-bezier(0.34, 1.5, 0.5, 1); }
    @keyframes pop { from { transform: scale(0.5); opacity: 0; } }
    .cart li { align-items: center; }
    .cart .who { display: flex; flex-direction: column; min-width: 0; flex: 1; font-weight: 600; }
    .cart .who small { color: var(--vx-muted); font-size: 12px; font-weight: 500; }
    .cart .step { display: inline-flex; align-items: center; gap: 8px; }
    .cart .step button { display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 1px solid var(--vx-border); border-radius: 50%; background: transparent; color: var(--vx-text); font-size: 16px; line-height: 1; cursor: pointer; transition: border-color 0.3s ease, background 0.3s ease; }
    .cart .step button:hover { border-color: var(--vx-primary); background: var(--vx-hover); }
    .cart .step b { min-width: 16px; text-align: center; font-variant-numeric: tabular-nums; }
    .cart .sub { min-width: 78px; text-align: right; font-variant-numeric: tabular-nums; }
    .cart .empty { justify-content: center; padding: 18px 0; color: var(--vx-muted); font-size: 13px; text-align: center; }
    .charge:disabled { opacity: 0.5; cursor: default; }
    .cart { display: flex; flex-direction: column; gap: 10px; margin: 0 0 16px; padding: 0; list-style: none; font-size: 14px; }
    .cart li { display: flex; justify-content: space-between; gap: 12px; }
    .total { display: flex; justify-content: space-between; align-items: baseline; padding: 14px 0; border-top: 1px solid var(--vx-border); }
    .total strong { font: 700 24px Inter, system-ui, sans-serif; }
    .pay { display: flex; gap: 8px; margin-bottom: 14px; }
    .method { flex: 1; min-height: 40px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-muted); font: 600 13px inherit; cursor: pointer; transition: background 0.2s, border-color 0.2s, color 0.2s; }
    .method:hover { background: var(--vx-hover); color: var(--vx-text); }
    .method.active { border-color: color-mix(in srgb, var(--vx-primary) 45%, transparent); background: var(--vx-active); color: var(--vx-primary); }
    .charge { position: relative; overflow: hidden; display: block; width: 100%; min-height: 50px; padding: 0 20px; border: 0; border-radius: 12px; background: #2f6bff; box-shadow: 0 14px 40px -12px #2f6bff; color: #fff; font: 700 15px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s cubic-bezier(0.22, 0.8, 0.2, 1); }
    .label, .amt { display: inline-block; will-change: transform; transition: transform 0.45s cubic-bezier(0.22, 0.8, 0.2, 1), opacity 0.35s ease; }
    .amt { position: absolute; top: 50%; right: 20px; margin-top: -0.6em; line-height: 1.2; opacity: 0; transform: translate3d(18px, 0, 0); font-variant-numeric: tabular-nums; }
    .charge:hover .label, .charge:focus-visible .label { transform: translate3d(-34%, 0, 0); }
    .charge:hover .amt, .charge:focus-visible .amt { opacity: 1; transform: none; }
    .charge:active { transform: scale(0.98); }
    @media (prefers-reduced-motion: reduce) { .charge, .label, .amt { transition: none; } }

    @media (min-width: 900px) {
      .intro { flex: none; }
      .layout { flex: 1; min-height: 0; grid-template-columns: minmax(0, 1fr) 320px; grid-template-rows: minmax(0, 1fr); align-items: stretch; }
      .cart { flex: 1; min-height: 0; overflow: auto; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .total { padding-block: 8px; }
      .pay { margin-bottom: 8px; }
    }

    .shelf { display: flex; flex-direction: column; gap: 10px; min-height: 0; }
    @media (min-width: 900px) {
      /* El área del catálogo se estira y se mide: cada tarjeta ocupa un reparto parejo del espacio. */
      .catalog { flex: 1; grid-template-rows: repeat(var(--rows), minmax(0, 1fr)); grid-auto-rows: auto; overflow: clip; overflow-clip-margin: 12px; }
    }
    @media (max-width: 599px) { .chips { width: 100%; overflow: hidden; } .chips button { flex: 1 1 auto; min-width: 0; padding: 0 6px; font-size: 12px; } }
  `,
})
export class Sales {
  protected readonly checkout = signal(false);
  protected readonly history = signal(false);

  private readonly store = inject(DemoStore);
  private readonly toast = inject(ToastService);

  /**
   * Lo que se vende: los productos con icono propio y, además, cualquier producto del inventario que
   * todavía no tenga el suyo (por ejemplo uno creado desde una compra), para que se pueda cobrar.
   */
  protected readonly products = computed<PosProduct[]>(() => {
    const known: PosProduct[] = POS_PRODUCTS;
    const names = known.map((p) => p.name.toLowerCase());
    const extra = new Map<string, PosProduct>();
    for (const p of this.store.products()) {
      const key = p.name.toLowerCase();
      if (extra.has(key) || names.some((n) => n === key || n.startsWith(key) || key.startsWith(n))) continue;
      extra.set(key, { icon: 'box', name: p.name, price: p.price, accent: 'var(--vx-primary)' });
    }
    return [...known, ...extra.values()];
  });
  protected readonly groups = GROUPS;
  protected readonly group = signal<(typeof GROUPS)[number]>('Todo');
  protected readonly query = signal('');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly grid = injectFittedGrid(this.host, '.catalog', { minWidth: 170, minHeight: 78, gap: 10, mobile: { cols: 2, rows: 5 } });
  protected readonly pageSize = computed(() => this.grid().cols * this.grid().rows);
  protected readonly page = signal(0);
  protected readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    const g = this.group();
    return this.products().filter((p) => (g === 'Todo' || groupOf(p.icon) === g) && p.name.toLowerCase().includes(q));
  });
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.shown().length / this.pageSize())));
  protected readonly current = computed(() => Math.min(this.page(), this.pages() - 1));
  protected readonly rows = computed(() =>
    this.shown().slice(this.current() * this.pageSize(), (this.current() + 1) * this.pageSize()),
  );
  protected readonly found = injectFound('/ventas', () => this.shown(), (p) => p.name, this.pageSize, this.page, () => { this.query.set(''); this.group.set('Todo'); });

  protected readonly methods = ['Efectivo', 'Tarjeta', 'Nequi'] as const;
  protected readonly method = signal<string>('Efectivo');
  protected readonly cart = signal<SaleLine[]>([]);
  protected readonly total = computed(() => this.cart().reduce((sum, l) => sum + l.qty * l.price, 0));
  protected readonly count = computed(() => this.cart().reduce((sum, l) => sum + l.qty, 0));

  protected stock(name: string): number | undefined {
    return this.store.stockOf(name);
  }

  protected inCart(name: string): number {
    return this.cart().find((l) => l.name === name)?.qty ?? 0;
  }

  protected add(product: { name: string; price: number }): void {
    this.change(product.name, 1, product.price);
  }

  /** Suma o resta unidades; respeta las existencias del inventario y quita la línea al llegar a cero. */
  protected change(name: string, delta: number, price?: number): void {
    const line = this.cart().find((l) => l.name === name);
    const qty = (line?.qty ?? 0) + delta;
    const available = this.stock(name);
    if (delta > 0 && available !== undefined && qty > available) {
      this.toast.error(available === 0 ? name + ' está agotado' : `Solo quedan ${available} de ${name}`);
      return;
    }
    if (qty <= 0) this.cart.update((list) => list.filter((l) => l.name !== name));
    else if (line) this.cart.update((list) => list.map((l) => (l.name === name ? { ...l, qty } : l)));
    else this.cart.update((list) => [...list, { name, qty, price: price ?? 0 }]);
  }

  /** La venta se cobró: se registra (descuenta stock) y el carrito queda libre para la siguiente. */
  protected complete(payment: { method: string; customer: string }): void {
    this.store.registerSale(this.cart(), payment.method, payment.customer);
    this.cart.set([]);
  }
}
