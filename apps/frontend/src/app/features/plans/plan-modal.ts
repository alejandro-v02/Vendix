import { Component, computed, effect, inject, input, model, signal, untracked } from '@angular/core';
import { ToastService } from '../../core/notifications/toast.service';
import { Modal } from '../../shared/modal/modal';
import { CopPipe } from '../../shared/pipes/cop.pipe';

export interface PlanOption {
  name: string;
  price: string;
  features: readonly string[];
}

/**
 * Cambio de plan: ciclo de cobro, datos de facturación y resumen. El pago real irá por una
 * pasarela externa; aquí no se piden datos de tarjeta.
 */
@Component({
  selector: 'app-plan-modal',
  imports: [Modal, CopPipe],
  template: `
    @if (plan(); as p) {
      <app-modal [(open)]="open" [title]="'Pasar al plan ' + p.name" subtitle="Cambias cuando quieras; puedes volver al anterior sin penalidad." icon="star" accent="var(--vx-violet)" size="lg" badge="Vista previa">
        <div class="cols"><div class="col">
        <span class="label" id="pm-cycle">Ciclo de cobro</span>
        <div class="choices" role="radiogroup" aria-labelledby="pm-cycle">
          <button type="button" role="radio" [attr.aria-checked]="cycle() === 'Mensual'" [class.on]="cycle() === 'Mensual'" (click)="cycle.set('Mensual')">Mensual</button>
          <button type="button" role="radio" [attr.aria-checked]="cycle() === 'Anual'" [class.on]="cycle() === 'Anual'" (click)="cycle.set('Anual')">Anual <em>−20 %</em></button>
        </div>

        <div class="summary">
          <ul>@for (f of p.features; track f) { <li>{{ f }}</li> }</ul>
          <div class="price">
            @if (monthly() === 0) {
              <strong>Gratis</strong>
            } @else {
              <strong>{{ charge() | cop }}</strong><span>{{ cycle() === 'Anual' ? 'por año' : 'por mes' }}</span>
              @if (cycle() === 'Anual') { <small>Equivale a {{ monthly() * 0.8 | cop }} al mes</small> }
            }
          </div>
        </div>

        @if (monthly() === 0) {
          <p class="warn">Al bajar a Inicial se limita a 1 usuario y 50 productos. Revisa que no superes esos límites antes de confirmar.</p>
        }

        </div><div class="col">
        <div class="grid">
          <div class="field wide">
            <label class="label" for="pm-name">Nombre o razón social *</label>
            <input id="pm-name" type="text" placeholder="Tienda La Esquina S.A.S." [class.invalid]="submitted() && !name()" [value]="name()" (input)="name.set($any($event.target).value)" />
          </div>
          <div class="field">
            <label class="label" for="pm-doc">NIT o cédula *</label>
            <input id="pm-doc" type="text" placeholder="900.123.456-7" [class.invalid]="submitted() && !doc()" [value]="doc()" (input)="doc.set($any($event.target).value)" />
          </div>
          <div class="field">
            <label class="label" for="pm-mail">Correo para la factura *</label>
            <input id="pm-mail" type="email" placeholder="pagos@tienda.com" [class.invalid]="submitted() && !mail()" [value]="mail()" (input)="mail.set($any($event.target).value)" />
          </div>
        </div>
        <p class="secure">Pagas en una pasarela segura (tarjeta, PSE o Nequi). Vendix nunca guarda los datos de tu tarjeta.</p>
        </div></div>
        <ng-container modal-footer>
          <button type="button" class="ghost" (click)="open.set(false)">Cancelar</button>
          <button type="button" class="primary" (click)="confirm()">{{ monthly() === 0 ? 'Confirmar cambio' : 'Continuar al pago' }}</button>
        </ng-container>
      </app-modal>
    }
  `,
  styles: `
    .cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 24px; align-items: start; }
    .col { min-width: 0; }
    .label { display: block; margin: 0 0 6px; color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    .choices { display: flex; gap: 8px; margin-bottom: 14px; }
    .choices button { display: inline-flex; align-items: center; gap: 8px; min-height: 38px; padding: 0 16px; border: 1px solid var(--vx-border); border-radius: 99px; background: transparent; color: var(--vx-text); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: background 0.3s ease, border-color 0.3s ease; }
    .choices button:hover { border-color: #6b5cff; }
    .choices button.on { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    em { padding: 2px 7px; border-radius: 99px; background: color-mix(in srgb, var(--vx-good) 24%, transparent); font-size: 11px; font-style: normal; }
    .on em { background: rgb(255 255 255 / 24%); }
    .summary { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 14px; padding: 16px; border-radius: 16px; background: linear-gradient(120deg, color-mix(in srgb, var(--vx-violet) 16%, transparent), color-mix(in srgb, var(--vx-pink) 12%, transparent)); }
    ul { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 14px; }
    li::before { content: '✓'; margin-right: 8px; color: var(--vx-good); font-weight: 700; }
    .price { display: flex; flex-direction: column; align-items: flex-end; text-align: right; }
    .price strong { font-size: 24px; letter-spacing: -0.02em; }
    .price span, .price small { color: var(--vx-muted); font-size: 12px; }
    .warn { margin: 0 0 14px; padding: 10px 12px; border-radius: 12px; background: color-mix(in srgb, var(--vx-warn) 14%, transparent); font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .field { min-width: 0; }
    .wide { grid-column: 1 / -1; }
    input { box-sizing: border-box; width: 100%; min-height: 44px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: var(--vx-hover); color: var(--vx-text); font: inherit; font-weight: 500; transition: border-color 0.3s ease; }
    input:hover, input:focus { border-color: #6b5cff; outline: none; }
    input.invalid { border-color: var(--vx-bad); }
    .secure { margin: 14px 0 0; color: var(--vx-muted); font-size: 12px; }
    .ghost, .primary { min-height: 44px; padding: 0 22px; border-radius: 12px; font: 700 14px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.3s ease; }
    .ghost { border: 1px solid var(--vx-border); background: transparent; color: var(--vx-text); }
    .ghost:hover { border-color: var(--vx-primary); }
    .primary { border: 0; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .primary:hover { transform: translateY(-2px); }
    .primary:active, .ghost:active { transform: scale(0.97); }
    :is(.ghost, .primary, .choices button):focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    @media (max-width: 760px) { .cols { grid-template-columns: minmax(0, 1fr); } }
    @media (max-height: 760px) { .secure { display: none; } }
    @media (max-height: 700px) {
      .choices { margin-bottom: 8px; }
      .summary { gap: 10px; margin-bottom: 8px; padding: 10px 14px; }
      ul { gap: 3px; font-size: 13px; }
      .price strong { font-size: 20px; }
      .grid { gap: 8px; }
      input { min-height: 38px; }
      .label { margin-bottom: 4px; font-size: 12px; }
    }
    @media (max-width: 599px) { .grid { grid-template-columns: minmax(0, 1fr); } .summary { flex-direction: column; align-items: flex-start; } .price { align-items: flex-start; text-align: left; } }
    @media (prefers-reduced-motion: reduce) { .primary, .ghost, .choices button { transition: none; } }
  `,
})
export class PlanModal {
  readonly open = model(false);
  readonly plan = input<PlanOption>();

  protected readonly cycle = signal<'Mensual' | 'Anual'>('Mensual');
  protected readonly name = signal('');
  protected readonly doc = signal('');
  protected readonly mail = signal('');
  protected readonly submitted = signal(false);
  protected readonly monthly = computed(() => Number((this.plan()?.price ?? '').replace(/\D/g, '')) || 0);
  protected readonly charge = computed(() => (this.cycle() === 'Anual' ? Math.round(this.monthly() * 12 * 0.8) : this.monthly()));
  private readonly toast = inject(ToastService);

  constructor() {
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        this.cycle.set('Mensual');
        this.name.set('');
        this.doc.set('');
        this.mail.set('');
        this.submitted.set(false);
      });
    });
  }

  protected confirm(): void {
    this.submitted.set(true);
    if (!this.name().trim() || !this.doc().trim() || !this.mail().trim()) return;
    this.toast.success(`Plan ${this.plan()?.name} solicitado (vista previa)`);
    this.open.set(false);
  }
}
