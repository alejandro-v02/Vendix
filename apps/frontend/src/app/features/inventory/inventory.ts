import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { injectFound } from '../../core/search/search-focus';
import { injectFittedRows } from '../../core/layout/page-size';
import { Icon, IconName } from '../../shared/icon/icon';
import { Pager } from '../../shared/pager/pager';
import { Card } from '../../shared/card/card';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { StatCard } from '../../shared/stat-card/stat-card';
import { StatusPill, Tone } from '../../shared/status-pill/status-pill';
import { FormModal } from '../../shared/form-modal/form-modal';
import { PRODUCT_FORM } from '../../shared/form-modal/forms';
import { Access } from '../../core/access/access.service';
import { DemoStore } from '../../core/data/demo-store';

/** Inventario con datos de ejemplo mientras llega el módulo real de productos. */
@Component({
  selector: 'app-inventory',
  imports: [FormModal, Icon, Pager, Card, CopPipe, StatCard, StatusPill],
  template: `
    <header class="intro">
      <h2>Inventario</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      @if (access.can('inventory.manage')) {
        <button type="button" class="vx-action" (click)="form.set(true)">Nuevo producto</button>
      }
    </header>

    <div class="summary vx-stagger">
      @for (s of summary(); track s.label) {
        <app-stat-card [style.--accent]="s.accent" [style.--accent-2]="s.accent2" [label]="s.label" [value]="s.value" [delta]="s.delta" [tone]="s.tone" [hint]="s.hint" [icon]="s.icon" [progress]="s.progress" />
      }
    </div>

    <app-card style="--accent: var(--vx-good)" heading="Productos" subtitle="Existencias por talla y color" [flush]="true">
      <div class="scroll">
        <table>
          <thead>
            <tr><th>Producto</th><th>Variante</th><th class="num">Precio</th><th>Stock</th><th>Estado</th></tr>
          </thead>
          <tbody>
            @for (p of rows(); track p.name + p.variant) {
              <tr [class.vx-found]="found() === p.name + ' ' + p.variant" [attr.data-tone]="tone(p.stock)" [style.--i]="$index">
                <td class="prod">
                  <span class="thumb" aria-hidden="true"><app-icon [name]="icon(p.name)" size="1em" [stroke]="1.7" /></span>
                  <span class="name">{{ p.name }}</span>
                </td>
                <td class="var"><span class="tag"><i class="swatch" [style.background]="swatch(p.variant)"></i>{{ p.variant }}</span></td>
                <td class="num price">{{ p.price | cop }}</td>
                <td class="stock">
                  <span class="qty">{{ p.stock }}<small> und.</small></span>
                  <span class="level" aria-hidden="true"><i [style.width.%]="level(p.stock)"></i></span>
                </td>
                <td class="state"><app-status-pill [tone]="tone(p.stock)"><i class="dot"></i>{{ label(p.stock) }}</app-status-pill></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pager [page]="current()" [pages]="pages()" (pageChange)="page.set($event)" />
    </app-card>
    <app-form-modal [(open)]="form" [spec]="spec" (submitted)="store.addProduct($event.values)" />
  `,
  styles: `
    .intro { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
    h2 { margin: 0; font-size: 24px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 14px; }
    th {
      padding: 10px 18px; border-bottom: 1px solid var(--vx-border); color: var(--vx-muted); font-size: 11px; font-weight: 700;
      text-align: left; text-transform: uppercase; letter-spacing: 0.08em;
      background: color-mix(in srgb, var(--vx-text) 4%, transparent);
    }
    td { padding: 7px 18px; border-bottom: 1px solid color-mix(in srgb, var(--vx-border) 55%, transparent); white-space: nowrap; }
    tbody tr { --c: var(--vx-good); position: relative; animation: row-in 0.5s cubic-bezier(0.22, 0.8, 0.2, 1) backwards; animation-delay: calc(var(--i, 0) * 35ms); }
    tbody tr[data-tone='warn'] { --c: var(--vx-warn); }
    tbody tr[data-tone='bad'] { --c: var(--vx-bad); }
    /* El fondo va en la fila, no en cada celda: así el degradado corre continuo de lado a lado.
       --row-h está registrada (ver estilos globales) para poder animar su intensidad. */
    tbody tr {
      --row-h: 0%;
      background: linear-gradient(90deg, color-mix(in srgb, var(--c) var(--row-h), transparent), color-mix(in srgb, var(--c) calc(var(--row-h) * 0.15), transparent) 85%, transparent);
      transition: --row-h 0.55s cubic-bezier(0.22, 0.8, 0.2, 1);
    }
    tbody tr:hover { --row-h: 14%; }
    /* Acento lateral: aparece creciendo desde el centro de la fila. */
    .prod { position: relative; }
    .prod::before { content: ''; position: absolute; left: 0; top: 18%; bottom: 18%; width: 3px; border-radius: 0 3px 3px 0; background: linear-gradient(var(--c), color-mix(in srgb, var(--c) 40%, var(--vx-violet))); transform: scaleY(0); transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1); }
    tbody tr:hover .prod::before { transform: scaleY(1); }
    tbody tr:last-child td { border-bottom: 0; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .prod { display: flex; align-items: center; gap: 12px; }
    .thumb { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 10px; color: var(--c); font-size: 17px; background: linear-gradient(135deg, color-mix(in srgb, var(--c) 26%, transparent), color-mix(in srgb, var(--vx-violet) 16%, transparent)); border: 1px solid color-mix(in srgb, var(--c) 30%, transparent); transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1); }
    tbody tr:hover .thumb { transform: scale(1.1) rotate(-5deg); }
    .name { font-weight: 650; }
    .tag { display: inline-flex; align-items: center; gap: 8px; padding: 4px 11px 4px 8px; border: 1px solid var(--vx-border); border-radius: 99px; background: color-mix(in srgb, var(--vx-text) 4%, transparent); font-size: 13px; font-weight: 500; }
    .swatch { display: block; width: 12px; height: 12px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--vx-text) 25%, transparent); }
    .price { font-weight: 700; }
    .stock { min-width: 130px; }
    .qty { font-weight: 700; font-variant-numeric: tabular-nums; }
    .qty small { color: var(--vx-muted); font-size: 12px; font-weight: 500; }
    .level { display: block; overflow: hidden; width: 96px; height: 5px; margin-top: 4px; border-radius: 3px; background: color-mix(in srgb, var(--c) 16%, transparent); }
    .level i { display: block; height: 100%; border-radius: 3px; background: linear-gradient(90deg, var(--c), color-mix(in srgb, var(--c) 55%, var(--vx-violet))); transform-origin: left; animation: level-in 0.9s cubic-bezier(0.22, 0.8, 0.2, 1) 0.25s backwards; }
    .dot { display: block; width: 6px; height: 6px; margin-right: 7px; border-radius: 50%; background: currentColor; }
    @keyframes row-in { from { opacity: 0; transform: translateY(8px); } }
    @keyframes level-in { from { transform: scaleX(0); } }
    @media (prefers-reduced-motion: reduce) {
      tbody tr, .level i { animation: none; } .prod::before, .thumb, tbody tr { transition: none; }
    }

    @media (min-width: 900px) {
      .intro, .summary { flex: none; }
      .summary { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      app-card { flex: 1 1 0; }
      .scroll { flex: 1 1 0; min-height: 0; overflow-x: auto; overflow-y: hidden; }
      app-pager { padding: 10px; border-top: 1px solid var(--vx-border); }
    }
    @media (min-width: 900px) {
      app-pager { padding: 6px; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      td { padding-block: 4px; }
      th { padding-block: 5px; }
      .thumb { width: 26px; height: 26px; border-radius: 8px; font-size: 14px; }
      .level { margin-top: 3px; }
      .summary { margin-bottom: 10px; }
    }

    @media (max-width: 599px) {
      table, tbody { display: block; }
      thead { display: none; }
      tbody tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'prod state' 'var price' 'stock stock'; align-items: center; gap: 8px 12px; padding: 14px 16px; border-bottom: 1px solid var(--vx-border); }
      td { padding: 0; border: 0; }
      .prod { grid-area: prod; white-space: normal; }
      .var { grid-area: var; }
      .price { grid-area: price; font-size: 15px; }
      .stock { grid-area: stock; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-width: 0; }
      .level { flex: 1; order: -1; width: auto; margin: 0; }
      .state { grid-area: state; justify-self: end; }
      tbody tr:hover { --row-h: 0%; }
    }
  `,
})
export class Inventory {
  protected readonly store = inject(DemoStore);
  protected readonly access = inject(Access);
  protected readonly form = signal(false);
  protected readonly spec = PRODUCT_FORM;

  protected readonly products = this.store.products;
  protected readonly pageSize = injectFittedRows(inject(ElementRef));
  protected readonly page = signal(0);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.products().length / this.pageSize())));
  protected readonly current = computed(() => Math.min(this.page(), this.pages() - 1));
  protected readonly found = injectFound('/inventario', () => this.products(), (p) => `${p.name} ${p.variant}`, this.pageSize, this.page);
  protected readonly rows = computed(() =>
    this.products().slice(this.current() * this.pageSize(), (this.current() + 1) * this.pageSize()),
  );

  protected readonly summary = computed(() => {
    const list = this.products();
    const total = list.length || 1;
    const units = list.reduce((sum, p) => sum + p.stock, 0);
    const low = list.filter((p) => p.stock > 0 && p.stock <= 4).length;
    const out = list.filter((p) => p.stock === 0).length;
    const share = (count: number) => Math.round((count / total) * 100);
    return [
      { label: 'Productos', icon: 'box' as const, value: String(list.length), delta: units + ' unidades', tone: 'good' as const, hint: 'Variantes activas en el catálogo', progress: 100 - share(out), accent: 'var(--vx-primary)', accent2: 'var(--vx-violet)' },
      { label: 'Con poco stock', icon: 'alert' as const, value: String(low), delta: 'Reponer pronto', tone: 'warn' as const, hint: share(low) + ' % del catálogo', progress: share(low), accent: 'var(--vx-warn)', accent2: 'var(--vx-lime)' },
      { label: 'Agotados', icon: 'close' as const, value: String(out), delta: 'Sin existencias', tone: 'bad' as const, hint: share(out) + ' % del catálogo', progress: share(out), accent: 'var(--vx-bad)', accent2: 'var(--vx-pink)' },
    ];
  });

  private static readonly ICONS: Record<string, IconName> = {
    Camiseta: 'shirt', Jean: 'pants', Gorra: 'cap', Tenis: 'sneaker', Chaqueta: 'jacket', Medias: 'socks', Camisa: 'shirt-collar',
    Short: 'shorts', Buso: 'hoodie', Sandalias: 'sandal', Cinturón: 'belt', Morral: 'backpack', Vestido: 'dress',
  };
  private static readonly COLORS: Record<string, string> = {
    Negro: '#1c1c1e', Blanco: '#ffffff', Azul: '#2f6bff', Gris: '#9ca3af', Verde: '#22c55e',
    Beige: '#e5d3b3', Café: '#8b5a2b', Rojo: '#ef4444',
  };

  protected icon(name: string): IconName {
    return Inventory.ICONS[name.split(' ')[0]] ?? 'box';
  }

  /** Color de la muestra según la palabra de color de la variante; sin color, un violeta neutro. */
  protected swatch(variant: string): string {
    const color = variant.split(' · ')[1];
    return Inventory.COLORS[color] ?? 'linear-gradient(135deg, var(--vx-primary), var(--vx-violet))';
  }

  /** Nivel de existencias para la barra: 30 unidades o más la llenan. */
  protected level(stock: number): number {
    return Math.max(stock === 0 ? 0 : 6, Math.min(100, (stock / 30) * 100));
  }

  protected tone(stock: number): Tone {
    return stock === 0 ? 'bad' : stock <= 4 ? 'warn' : 'good';
  }

  protected label(stock: number): string {
    return stock === 0 ? 'Agotado' : stock <= 4 ? 'Poco stock' : 'Disponible';
  }
}
