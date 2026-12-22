import { Component, computed, input } from '@angular/core';

/** Vista previa del catálogo y de un recibo, con lo que se va escribiendo. */
@Component({
  selector: 'app-store-preview',
  template: `
    <section class="vx-glass box">
      <h3>Así te ven tus clientes</h3>
      <div class="store">
        <div class="banner"></div>
        <div class="avatar">{{ initials() }}</div>
        <strong>{{ name() || 'Tu negocio' }}</strong>
        <small>{{ kind() }} · {{ city() }}</small>
        <code>/catalogo/{{ slug() || 'tu-negocio' }}</code>
      </div>
      <dl class="receipt">
        <div><dt>Camiseta básica</dt><dd>{{ money(35000) }}</dd></div>
        <div><dt>IVA</dt><dd>{{ tax() }}</dd></div>
        <div class="total"><dt>Total</dt><dd>{{ money(35000 * (1 + rate())) }}</dd></div>
      </dl>
    </section>
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 0; }
    .box { display: flex; flex: 1; flex-direction: column; justify-content: space-between; gap: 12px; padding: 18px; }
    h3 { margin: 0; font-size: 15px; }
    .store { display: flex; flex-direction: column; align-items: center; gap: 3px; padding-bottom: 12px; overflow: hidden; border: 1px solid var(--vx-border); border-radius: 16px; text-align: center; }
    .banner { align-self: stretch; height: 62px; background: linear-gradient(120deg, #2f6bff, #8a4dff 55%, #ff3d8b); }
    .avatar { position: relative; display: grid; place-items: center; width: 52px; height: 52px; margin-top: -28px; border: 3px solid light-dark(#fff, #1c1c1e); border-radius: 16px; background: linear-gradient(135deg, #00c6ff, #2f6bff); color: #fff; font: 700 17px Inter, system-ui, sans-serif; }
    strong { max-width: 90%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    small { color: var(--vx-muted); font-size: 12px; }
    code { max-width: 90%; margin-top: 4px; padding: 3px 10px; overflow: hidden; border-radius: 20px; background: var(--vx-hover); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
    .receipt { margin: 0; padding: 10px 14px; border: 1px dashed var(--vx-border); border-radius: 14px; font-size: 13px; }
    .receipt div { display: flex; justify-content: space-between; padding: 3px 0; }
    dt { color: var(--vx-muted); }
    dd { margin: 0; font-variant-numeric: tabular-nums; }
    .total { border-top: 1px solid var(--vx-border); margin-top: 4px; padding-top: 7px; font-weight: 700; }
    .total dt { color: inherit; }
    @media (min-width: 900px) and (max-height: 760px) {
      .box { padding: 14px; gap: 8px; }
      .banner { height: 44px; }
    }
  `,
})
export class StorePreview {
  readonly name = input('');
  readonly slug = input('');
  readonly kind = input('');
  readonly city = input('');
  readonly currency = input('');
  readonly tax = input('');

  protected readonly initials = computed(() =>
    (this.name() || 'Tu negocio').split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase(),
  );
  protected readonly rate = computed(() => (parseInt(this.tax(), 10) || 0) / 100);

  /** Precio de ejemplo en la moneda elegida (tasa fija, solo ilustrativa). */
  protected money(pesos: number): string {
    const dollars = this.currency().includes('USD');
    return dollars
      ? `US$ ${(pesos / 4000).toFixed(2)}`
      : `$ ${Math.round(pesos).toLocaleString('es-CO')}`;
  }
}
