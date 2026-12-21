import { Component, computed, signal } from '@angular/core';
import { POS_PRODUCTS } from '../../core/data/demo-data';
import { injectFound } from '../../core/search/search-focus';
import { injectPageSize } from '../../core/layout/page-size';
import { Pager } from '../../shared/pager/pager';
import { Card } from '../../shared/card/card';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { StatusPill } from '../../shared/status-pill/status-pill';

/** Punto de venta con datos de ejemplo mientras llega el módulo real de ventas. */
@Component({
  selector: 'app-sales',
  imports: [Pager, Card, CopPipe, StatusPill],
  template: `
    <header class="intro">
      <h2>Vende en segundos</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
    </header>

    <div class="layout">
      <div class="shelf">
      <div class="catalog vx-stagger" [class.big]="pageSize() === 16">
        @for (p of rows(); track p.name) {
          <button type="button" class="product vx-glass" [class.vx-found]="found() === p.name" [style.--accent]="p.accent">
            <span class="emoji" aria-hidden="true">{{ p.emoji }}</span>
            <span class="pname">{{ p.name }}</span>
            <span class="price">{{ p.price | cop }}</span>
          </button>
        }
      </div>
      <app-pager [page]="current()" [pages]="pages()" (pageChange)="page.set($event)" />
      </div>

      <app-card style="--accent: var(--vx-good)" heading="Venta actual" subtitle="3 artículos">
        <ul class="cart">
          @for (line of cart; track line.name) {
            <li><span>{{ line.qty }} × {{ line.name }}</span><span>{{ line.qty * line.price | cop }}</span></li>
          }
        </ul>
        <div class="total"><span>Total</span><strong>{{ total | cop }}</strong></div>
        <div class="pay">
          <button type="button" class="method">Efectivo</button>
          <button type="button" class="method active">Tarjeta</button>
          <button type="button" class="method">Nequi</button>
        </div>
        <button type="button" class="charge" [attr.aria-label]="'Cobrar ' + (total | cop)"><span class="label">Cobrar</span><span class="amt" aria-hidden="true">{{ total | cop }}</span></button>
      </app-card>
    </div>
  `,
  styles: `
    .intro { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 24px; }
    .layout { display: grid; grid-template-columns: 1fr; gap: 16px; align-items: start; }
    @media (min-width: 1100px) { .layout { grid-template-columns: 1fr 340px; } }
    .catalog { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
    .product { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 16px; border-radius: 18px; color: inherit; font: inherit; text-align: left; cursor: pointer; border-color: color-mix(in srgb, var(--accent) 28%, var(--vx-border)); transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease; }
    .product:hover { transform: translateY(-3px); border-color: color-mix(in srgb, var(--accent) 70%, transparent); }
    .product::after { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: inherit; box-shadow: 0 16px 30px -18px color-mix(in srgb, var(--accent) 65%, transparent); opacity: 0; transition: opacity 0.4s ease; pointer-events: none; }
    .product:hover::after { opacity: 1; }
    .product:active { transform: scale(0.98); transition-duration: 0.12s; }
    .product:focus-visible, .method:focus-visible, .charge:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .emoji { font-size: 30px; }
    .pname { font-weight: 600; }
    .price { color: var(--vx-muted); font-size: 13px; font-variant-numeric: tabular-nums; }
    .cart { display: flex; flex-direction: column; gap: 10px; margin: 0 0 16px; padding: 0; list-style: none; font-size: 14px; }
    .cart li { display: flex; justify-content: space-between; gap: 12px; }
    .total { display: flex; justify-content: space-between; align-items: baseline; padding: 14px 0; border-top: 1px solid var(--vx-border); }
    .total strong { font: 700 24px Sora, system-ui, sans-serif; }
    .pay { display: flex; gap: 8px; margin-bottom: 14px; }
    .method { flex: 1; min-height: 40px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-muted); font: 600 13px inherit; cursor: pointer; transition: background 0.2s, border-color 0.2s, color 0.2s; }
    .method:hover { background: var(--vx-hover); color: var(--vx-text); }
    .method.active { border-color: color-mix(in srgb, var(--vx-primary) 45%, transparent); background: var(--vx-active); color: var(--vx-primary); }
    .charge { position: relative; overflow: hidden; display: block; width: 100%; min-height: 50px; padding: 0 20px; border: 0; border-radius: 12px; background: #2f6bff; box-shadow: 0 14px 40px -12px #2f6bff; color: #fff; font: 700 15px Sora, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s cubic-bezier(0.22, 0.8, 0.2, 1); }
    .label, .amt { display: inline-block; will-change: transform; transition: transform 0.45s cubic-bezier(0.22, 0.8, 0.2, 1), opacity 0.35s ease; }
    .amt { position: absolute; top: 50%; right: 20px; margin-top: -0.6em; line-height: 1.2; opacity: 0; transform: translate3d(18px, 0, 0); font-variant-numeric: tabular-nums; }
    .charge:hover .label, .charge:focus-visible .label { transform: translate3d(-34%, 0, 0); }
    .charge:hover .amt, .charge:focus-visible .amt { opacity: 1; transform: none; }
    .charge:active { transform: scale(0.98); }
    @media (prefers-reduced-motion: reduce) { .charge, .label, .amt { transition: none; } }

    @media (min-width: 900px) {
      .intro { flex: none; }
      .layout { flex: 1; min-height: 0; grid-template-columns: minmax(0, 1fr) 320px; grid-template-rows: minmax(0, 1fr); align-items: stretch; }
      .catalog { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); min-height: 0; }
      .product { align-items: center; justify-content: center; text-align: center; min-height: 0; }
      .emoji { font-size: clamp(30px, 8vh, 64px); }
      .cart { flex: 1; min-height: 0; overflow: auto; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .total { padding-block: 8px; }
      .pay { margin-bottom: 8px; }
    }

    .shelf { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
    @media (min-width: 900px) {
      .catalog { flex: 1; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .catalog.big { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 14px; }
      /* La tarjeta mide su propio tamaño: el contenido crece cuando ella crece. */
      .product { container-type: size; gap: 2px; padding: 8px; }
      .emoji { font-size: clamp(22px, 34cqh, 96px); line-height: 1.2; }
      .pname { font-size: clamp(13px, 10cqh, 19px); }
      .price { font-size: clamp(12px, 9cqh, 17px); }
    }
    @container (min-height: 140px) {
      .emoji { display: grid; place-items: center; width: 56cqh; height: 56cqh; margin-bottom: 4cqh; border-radius: 30%; background: color-mix(in srgb, var(--accent) 18%, transparent); font-size: 30cqh; }
      .price { padding: 2px 12px; border-radius: 99px; background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--vx-text); font-weight: 700; }
    }
  `,
})
export class Sales {

  protected readonly products = POS_PRODUCTS;
  protected readonly pageSize = injectPageSize(16);
  protected readonly page = signal(0);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.products.length / this.pageSize())));
  protected readonly current = computed(() => Math.min(this.page(), this.pages() - 1));
  protected readonly rows = computed(() =>
    this.products.slice(this.current() * this.pageSize(), (this.current() + 1) * this.pageSize()),
  );
  protected readonly found = injectFound('/ventas', () => this.products, (p) => p.name, this.pageSize, this.page);

  protected readonly cart = [
    { name: 'Camiseta básica', qty: 2, price: 45000 },
    { name: 'Gorra deportiva', qty: 1, price: 39000 },
  ];

  protected readonly total = this.cart.reduce((sum, l) => sum + l.qty * l.price, 0);
}
