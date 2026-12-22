import { Component, computed, signal, inject } from '@angular/core';
import { injectFound } from '../../core/search/search-focus';
import { injectCardGrid } from '../../core/layout/page-size';
import { Pager } from '../../shared/pager/pager';
import { StatusPill } from '../../shared/status-pill/status-pill';
import { FormModal } from '../../shared/form-modal/form-modal';
import { CUSTOMER_FORM } from '../../shared/form-modal/forms';
import { DemoStore } from '../../core/data/demo-store';
import { ToastService } from '../../core/notifications/toast.service';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { FormSpec } from '../../shared/form-modal/form-types';

/** Clientes como tarjetas de contacto, con buscador. Datos simulados. */
@Component({
  selector: 'app-customers',
  imports: [CopPipe, FormModal, Pager, StatusPill],
  template: `
    <header class="vx-intro">
      <h2>Tus clientes</h2>
      <app-status-pill>Datos de ejemplo</app-status-pill>
      <button type="button" class="vx-action" (click)="form.set(true)">Nuevo cliente</button>
      <button type="button" class="ghost" [disabled]="!store.debtors().length" (click)="payment.set(true)">Registrar abono</button>
    </header>

    <div class="vx-glass toolbar">
      <input type="search" placeholder="Buscar por nombre…" aria-label="Buscar cliente" (input)="query.set($any($event.target).value); page.set(0)" />
      <span><strong>248</strong> clientes</span>
      <span><strong>31</strong> nuevos este mes</span>
      <span><strong>{{ store.totalDebt() | cop }}</strong> por cobrar</span>
    </div>

    <div class="people vx-stagger" [style.--cols]="grid().cols" [style.--rows]="grid().rows">
      @for (c of rows(); track c.name) {
        <article class="vx-glass person" [class.vx-found]="found() === c.name" [style.--a]="c.a" [style.--b]="c.b">
          <span class="avatar" aria-hidden="true">{{ initials(c.name) }}</span>
          <h3>{{ c.name }}</h3>
          <p>{{ c.phone }}</p>
          <app-status-pill [tone]="c.tone">{{ c.tag }}</app-status-pill>
          <dl>
            <div><dt>Compras</dt><dd>{{ c.visits }}</dd></div>
            <div><dt>Total</dt><dd>{{ c.total }}</dd></div>
          </dl>
        </article>
      } @empty {
        <p>No hay clientes con ese nombre.</p>
      }
    </div>

    <app-pager [page]="current()" [pages]="pages()" (pageChange)="page.set($event)" />
    <app-form-modal [(open)]="form" [spec]="spec" (submitted)="store.addCustomer($event.values)" />
    <app-form-modal [(open)]="payment" [spec]="paymentSpec()" (submitted)="pay($event.values)" />
  `,
  styles: `
    .ghost { min-height: 42px; padding: 0 18px; border: 1px solid var(--vx-border); border-radius: 12px; background: transparent; color: var(--vx-text); font: 700 14px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease, opacity 0.3s ease; }
    .ghost:hover:not(:disabled) { border-color: var(--vx-primary); }
    .ghost:disabled { opacity: 0.45; cursor: default; }
    .ghost:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 26px; padding: 12px 18px; margin-bottom: 16px; color: var(--vx-muted); font-size: 13px; }
    .toolbar strong { color: var(--vx-text); font: 700 17px Inter, system-ui, sans-serif; }
    input { flex: 1; min-width: 200px; min-height: 42px; padding: 0 16px; border: 1px solid var(--vx-border); border-radius: 99px; background: var(--vx-hover); color: var(--vx-text); font: inherit; transition: border-color 0.3s ease; }
    input:focus { border-color: var(--vx-primary); outline: none; }
    .people { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
    .person { position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 0 18px 18px; text-align: center; transition: transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.4s ease; }
    .person::before { content: ''; align-self: stretch; height: 64px; margin: 0 -18px; background: linear-gradient(120deg, var(--a), var(--b)); opacity: 0.85; }
    .person:hover { transform: translateY(-4px); border-color: var(--a); }
    .avatar { display: grid; place-items: center; width: 68px; height: 68px; margin-top: -42px; border: 4px solid var(--vx-bg); border-radius: 50%; background: linear-gradient(135deg, var(--a), var(--b)); color: #fff; font: 800 20px Inter, system-ui, sans-serif; transition: transform 0.4s cubic-bezier(0.34, 1.4, 0.5, 1); }
    .person:hover .avatar { transform: scale(1.08); }
    h3 { margin: 0; font-size: 16px; }
    p { margin: 0; color: var(--vx-muted); font-size: 13px; }
    dl { display: flex; align-self: stretch; margin: 8px 0 0; border-top: 1px solid var(--vx-border); }
    dl div { flex: 1; padding-top: 10px; }
    dt { color: var(--vx-muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
    dd { margin: 2px 0 0; font-size: 14px; font-weight: 700; white-space: nowrap; }

    @media (min-width: 900px) {
      .vx-intro, .toolbar, app-pager { flex: none; }
      .people { flex: 1; min-height: 0; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); }
      .person { justify-content: center; min-height: 0; gap: 4px; padding-bottom: 10px; }
      app-pager { margin-top: 12px; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .toolbar { padding-block: 7px; margin-bottom: 10px; }
      input { min-height: 34px; }
      .people { gap: 10px; }
      .person { padding: 8px 12px; }
      .person::before { display: none; }
      .avatar { width: 40px; height: 40px; margin: 0; border: 0; font-size: 14px; }
      h3 { font-size: 14px; }
      dl { margin-top: 2px; }
      dl div { padding-top: 4px; }
      dt { display: none; }
    }

    .avatar { position: relative; z-index: 1; flex: none; }
    @media (min-width: 900px) {
      .people { grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); grid-template-rows: repeat(var(--rows), minmax(0, 1fr)); gap: 12px; }
      .person { justify-content: center; overflow: hidden; padding: 0 14px 8px; gap: 3px; }
      /* La franja de color crece y absorbe el espacio libre: no quedan huecos. */
      .person::before { display: block; flex: 1 1 24px; min-height: 18px; height: auto; margin: 0 -14px; }
      .avatar { width: 48px; height: 48px; margin-top: -26px; border: 3px solid var(--vx-bg); font-size: 15px; }
      h3 { max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 14px; }
      p { font-size: 12px; }
      dl { margin-top: 6px; }
      dl div { padding-top: 6px; }
      dt { display: none; }
    }
    /* Portátiles: tarjeta acostada y centrada. */
    @media (max-width: 599px), (min-width: 900px) and (max-height: 799px) {
      .person { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-areas: 'avatar name' 'avatar phone' 'tag tag' 'stats stats'; align-content: center; align-items: center; justify-items: start; column-gap: 10px; row-gap: 2px; padding: 8px 12px; text-align: left; }
      .person::before { display: none; }
      .avatar { grid-area: avatar; width: 38px; height: 38px; margin: 0; border: 0; }
      h3 { grid-area: name; }
      p { grid-area: phone; }
      app-status-pill { grid-area: tag; justify-self: center; margin-top: 4px; }
      dl { grid-area: stats; justify-self: stretch; margin-top: 4px; text-align: center; }
      dl div { padding-top: 3px; }
    }
  `,
})
export class Customers {
  protected readonly store = inject(DemoStore);
  protected readonly form = signal(false);
  protected readonly spec = CUSTOMER_FORM;
  protected readonly payment = signal(false);
  private readonly toast = inject(ToastService);

  /** El formulario de abono ofrece solo a quienes deben. */
  protected readonly paymentSpec = computed<FormSpec>(() => ({
    title: 'Registrar abono',
    subtitle: 'El cliente paga una parte o toda su deuda. Si cubre todo, queda al día.',
    icon: 'wallet',
    accent: 'var(--vx-good)',
    submitLabel: 'Registrar abono',
    success: 'Abono registrado',
    fields: [
      { key: 'customer', label: 'Cliente', kind: 'select', required: true, options: this.store.debtors().map((d) => d.name), wide: true },
      { key: 'amount', label: 'Valor del abono', kind: 'money', required: true, positive: true, placeholder: '50000', hint: 'Si pasa de lo que debe, se toma solo la deuda.' },
      { key: 'method', label: 'Medio de pago', kind: 'select', options: ['Efectivo', 'Nequi', 'Transferencia'] },
    ],
  }));

  protected pay(values: Record<string, string>): void {
    const left = this.store.payDebt(values['customer'], Number(values['amount']) || 0);
    if (left === 0) this.toast.success(values['customer'] + ' quedó al día');
  }
  protected readonly query = signal('');

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.store.customers().filter((c) => c.name.toLowerCase().includes(q));
  });

  protected readonly grid = injectCardGrid();
  protected readonly pageSize = computed(() => this.grid().cols * this.grid().rows);
  protected readonly page = signal(0);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.visible().length / this.pageSize())));
  protected readonly current = computed(() => Math.min(this.page(), this.pages() - 1));
  protected readonly found = injectFound('/clientes', () => this.store.customers(), (c) => c.name, this.pageSize, this.page, () => this.query.set(''));
  protected readonly rows = computed(() =>
    this.visible().slice(this.current() * this.pageSize(), (this.current() + 1) * this.pageSize()),
  );

  protected initials(name: string): string {
    return name.split(' ').map((part) => part[0]).join('').slice(0, 2);
  }
}
