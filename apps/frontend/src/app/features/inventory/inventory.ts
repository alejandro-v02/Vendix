import { Component, computed, signal } from '@angular/core';
import { INVENTORY } from '../../core/data/demo-data';
import { injectFound } from '../../core/search/search-focus';
import { injectPageSize } from '../../core/layout/page-size';
import { Pager } from '../../shared/pager/pager';
import { Card } from '../../shared/card/card';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { StatusPill, Tone } from '../../shared/status-pill/status-pill';

/** Inventario con datos de ejemplo mientras llega el módulo real de productos. */
@Component({
  selector: 'app-inventory',
  imports: [Pager, Card, CopPipe, StatusPill],
  template: `
    <header class="intro">
      <h2>Inventario</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
    </header>

    <div class="summary vx-stagger">
      <div class="chip vx-glass" style="--accent: var(--vx-primary)"><strong>{{ products.length }}</strong><span>productos</span></div>
      <div class="chip vx-glass" style="--accent: var(--vx-warn)"><strong>{{ lowCount }}</strong><span>con poco stock</span></div>
      <div class="chip vx-glass" style="--accent: var(--vx-bad)"><strong>{{ soldOut }}</strong><span>agotados</span></div>
    </div>

    <app-card style="--accent: var(--vx-good)" heading="Productos" subtitle="Existencias por talla y color" [flush]="true">
      <div class="scroll">
        <table>
          <thead>
            <tr><th>Producto</th><th>Variante</th><th class="num">Precio</th><th class="num">Stock</th><th>Estado</th></tr>
          </thead>
          <tbody>
            @for (p of rows(); track p.name + p.variant) {
              <tr [class.vx-found]="found() === p.name + ' ' + p.variant">
                <td class="name">{{ p.name }}</td>
                <td>{{ p.variant }}</td>
                <td class="num">{{ p.price | cop }}</td>
                <td class="num">{{ p.stock }}</td>
                <td><app-status-pill [tone]="tone(p.stock)">{{ label(p.stock) }}</app-status-pill></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pager [page]="current()" [pages]="pages()" (pageChange)="page.set($event)" />
    </app-card>
  `,
  styles: `
    .intro { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 24px; }
    .summary { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
    .chip { display: flex; align-items: baseline; gap: 8px; padding: 12px 18px; border-radius: 16px; border-color: color-mix(in srgb, var(--accent) 30%, var(--vx-border)); transition: transform 0.35s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.35s ease; }
    .chip:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--accent) 70%, transparent); }
    .chip strong { font: 700 22px Sora, system-ui, sans-serif; }
    .chip span { color: var(--vx-muted); font-size: 13px; }
    .scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { padding: 10px 22px; border-bottom: 1px solid var(--vx-border); color: var(--vx-muted); font-size: 12px; font-weight: 700; text-align: left; text-transform: uppercase; letter-spacing: 0.04em; }
    td { padding: 14px 22px; border-bottom: 1px solid var(--vx-border); white-space: nowrap; }
    tbody tr { transition: background 0.3s ease; }
    tbody tr:hover { background: color-mix(in srgb, var(--accent) 8%, transparent); }
    tbody tr:last-child td { border-bottom: 0; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .name { font-weight: 600; }

    @media (min-width: 900px) {
      .intro, .summary { flex: none; }
      .summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
      app-card { flex: 0 1 auto; }
      .scroll { min-height: 0; overflow: auto; }
      app-pager { padding: 10px; border-top: 1px solid var(--vx-border); }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .chip { padding: 8px 14px; }
      td { padding-block: 8px; }
      th { padding-block: 6px; }
    }

    @media (min-width: 900px) {
      td { padding-block: 9px; }
      app-pager { padding: 6px; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      td { padding-block: 3px; }
      th { padding-block: 4px; }
      .chip { padding-block: 6px; }
      .summary { margin-bottom: 10px; }
    }

    @media (max-width: 599px) {
      table, tbody { display: block; }
      thead { display: none; }
      tbody tr { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: 'name name state' 'variant stock price'; align-items: center; gap: 4px 12px; padding: 10px 16px; border-bottom: 1px solid var(--vx-border); }
      td { padding: 0; border: 0; }
      td:nth-child(1) { grid-area: name; white-space: normal; }
      td:nth-child(2) { grid-area: variant; color: var(--vx-muted); font-size: 13px; }
      td:nth-child(3) { grid-area: price; font-weight: 700; }
      td:nth-child(4) { grid-area: stock; color: var(--vx-muted); font-size: 13px; }
      td:nth-child(4)::after { content: ' und.'; }
      td:nth-child(5) { grid-area: state; justify-self: end; }
    }
  `,
})
export class Inventory {

  protected readonly products = INVENTORY;
  protected readonly pageSize = injectPageSize();
  protected readonly page = signal(0);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.products.length / this.pageSize())));
  protected readonly current = computed(() => Math.min(this.page(), this.pages() - 1));
  protected readonly found = injectFound('/inventario', () => this.products, (p) => `${p.name} ${p.variant}`, this.pageSize, this.page);
  protected readonly rows = computed(() =>
    this.products.slice(this.current() * this.pageSize(), (this.current() + 1) * this.pageSize()),
  );

  protected readonly lowCount = this.products.filter((p) => p.stock > 0 && p.stock <= 4).length;
  protected readonly soldOut = this.products.filter((p) => p.stock === 0).length;

  protected tone(stock: number): Tone {
    return stock === 0 ? 'bad' : stock <= 4 ? 'warn' : 'good';
  }

  protected label(stock: number): string {
    return stock === 0 ? 'Agotado' : stock <= 4 ? 'Poco stock' : 'Disponible';
  }
}
