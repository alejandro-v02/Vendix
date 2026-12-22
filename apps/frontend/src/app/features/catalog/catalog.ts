import { Component, computed, signal, inject } from '@angular/core';
import { injectFound } from '../../core/search/search-focus';
import { injectPageSize } from '../../core/layout/page-size';
import { Icon } from '../../shared/icon/icon';
import { Pager } from '../../shared/pager/pager';
import { StatusPill } from '../../shared/status-pill/status-pill';
import { FormModal } from '../../shared/form-modal/form-modal';
import { CATALOG_FORM } from '../../shared/form-modal/forms';
import { DemoStore } from '../../core/data/demo-store';

/** Catálogo como vitrina: portada, filtros y galería de productos. Datos simulados. */
@Component({
  selector: 'app-catalog',
  imports: [FormModal, Icon, Pager, StatusPill],
  template: `
    <header class="vx-intro">
      <h2>Catálogo en línea</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      <button type="button" class="vx-action" (click)="form.set(true)">Publicar producto</button>
    </header>

    <section class="hero">
      <div><small>Tu tienda pública</small><h3>Tienda La Esquina</h3><p>vendix.co/la-esquina</p></div>
      <ul>
        <li><strong>86</strong>publicados</li>
        <li><strong>1.204</strong>visitas</li>
        <li><strong>42</strong>pedidos</li>
      </ul>
    </section>

    <div class="chips" role="group" aria-label="Filtrar por categoría">
      @for (c of categories; track c) {
        <button type="button" [class.active]="category() === c" [attr.aria-pressed]="category() === c" (click)="category.set(c); page.set(0)">{{ c }}</button>
      }
    </div>

    <div class="gallery vx-stagger" [class.dozen]="pageSize() === 12">
      @for (p of rows(); track p.name) {
        <article class="vx-glass item" [class.vx-found]="found() === p.name" [style.--a]="p.a" [style.--b]="p.b">
          <div class="photo"><span aria-hidden="true"><app-icon [name]="p.icon" size="1em" [stroke]="1.4" /></span></div>
          <div class="info">
            <strong>{{ p.name }}</strong>
            <div class="row"><span>{{ p.price }}</span><app-status-pill [tone]="p.visible ? 'good' : 'bad'">{{ p.visible ? 'Visible' : 'Agotado' }}</app-status-pill></div>
          </div>
        </article>
      }
    </div>

    <app-pager [page]="current()" [pages]="pages()" (pageChange)="page.set($event)" />
    <app-form-modal [(open)]="form" [spec]="spec" (submitted)="publish($event.values)" />
  `,
  styles: `
    .hero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 26px 30px; border-radius: 26px; background: linear-gradient(120deg, #2f6bff, #8a4dff 55%, #ff3d8b); color: #fff; }
    .hero h3 { margin: 4px 0; font-size: 28px; }
    .hero p { margin: 0; opacity: 0.85; }
    .hero ul { display: flex; gap: 28px; margin: 0; padding: 0; list-style: none; font-size: 13px; }
    .hero li { display: flex; flex-direction: column; align-items: center; }
    .hero strong { font: 800 26px Inter, system-ui, sans-serif; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }
    .chips button { min-height: 38px; padding: 0 18px; border: 1px solid var(--vx-border); border-radius: 99px; background: transparent; color: var(--vx-muted); font: 600 13px inherit; cursor: pointer; transition: background 0.3s ease, color 0.3s ease; }
    .chips button.active { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 16px; }
    .item { overflow: hidden; transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease; }
    .item:hover { transform: translateY(-5px); border-color: var(--a); }
    .photo { display: grid; place-items: center; height: 150px; background: linear-gradient(135deg, var(--a), var(--b)); color: #fff; font-size: 62px; }
    .photo span { display: grid; place-items: center; transition: transform 0.5s cubic-bezier(0.34, 1.4, 0.5, 1); }
    .item:hover .photo span { transform: scale(1.15) rotate(-6deg); }
    .info { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--vx-muted); font-size: 13px; }

    @media (min-width: 900px) {
      .vx-intro, .hero, .chips { flex: none; }
      .hero { padding: 16px 24px; }
      .chips { margin-block: 12px; }
      .gallery { flex: 1; min-height: 0; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); }
      .item { display: flex; flex-direction: column; min-height: 0; }
      .photo { flex: 1; height: auto; min-height: 0; font-size: clamp(30px, 7vh, 60px); }
      .info { gap: 4px; padding: 8px 14px; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .hero { padding: 10px 18px; }
      .hero h3 { font-size: 20px; }
      .hero strong { font-size: 19px; }
      .chips { margin-block: 8px; }
      .chips button { min-height: 30px; }
      .gallery { gap: 10px; }
      .info { flex-direction: row; justify-content: space-between; align-items: center; }
    }

    @media (min-width: 900px) {
      app-pager { flex: none; margin-top: 8px; }
      .gallery { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .gallery.dozen { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
    @media (min-width: 900px) and (max-height: 799px) {
      .item { flex-direction: row; }
      .photo { flex: none; width: 80px; font-size: 32px; }
      .info { flex: 1; flex-direction: column; align-items: stretch; justify-content: center; }
    }

    @media (max-width: 599px) {
      .gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .photo { height: 96px; font-size: 42px; }
      .info { padding: 10px; }
      .row { flex-direction: column; align-items: flex-start; }
      .hero { padding: 18px 20px; }
    }
  `,
})
export class Catalog {
  private readonly store = inject(DemoStore);
  protected readonly form = signal(false);
  protected readonly spec = CATALOG_FORM;
  protected readonly categories = ['Todo', 'Ropa', 'Calzado', 'Accesorios'];
  protected readonly category = signal('Todo');


  protected readonly visible = computed(() =>
    this.store.catalog().filter((p) => this.category() === 'Todo' || p.category === this.category()),
  );

  protected publish(values: Record<string, string>): void {
    this.store.publish(values['product'], '$ ' + Number(values['price'] || 0).toLocaleString('es-CO'), values['category']);
    this.category.set('Todo');
    this.page.set(0);
  }

  protected readonly pageSize = injectPageSize();
  protected readonly page = signal(0);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.visible().length / this.pageSize())));
  protected readonly current = computed(() => Math.min(this.page(), this.pages() - 1));
  protected readonly found = injectFound('/catalogo', () => this.store.catalog(), (p) => p.name, this.pageSize, this.page, () => this.category.set('Todo'));
  protected readonly rows = computed(() =>
    this.visible().slice(this.current() * this.pageSize(), (this.current() + 1) * this.pageSize()),
  );
}
