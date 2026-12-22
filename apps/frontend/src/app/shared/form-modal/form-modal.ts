import { Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { ToastService } from '../../core/notifications/toast.service';
import { CopPipe } from '../pipes/cop.pipe';
import { Modal } from '../modal/modal';
import { Select } from '../select/select';
import { FormField, FormLine, FormSpec, FormValues } from './form-types';

/** Texto de la primera opción de una lista de productos que admite productos nuevos. */
const NEW_PRODUCT = '+ Producto nuevo…';

/** Fecha de hoy en la zona del equipo (toISOString usaría UTC y de noche daría el día siguiente). */
function localToday(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

let nextFormId = 0;

/**
 * Formulario en un modal, descrito por una lista de campos. Sirve para ver qué datos pedirá cada
 * módulo cuando funcione de verdad: valida lo obligatorio, pero todavía no guarda en ningún lado.
 */
@Component({
  selector: 'app-form-modal',
  imports: [Modal, Select, CopPipe],
  template: `
    <app-modal [(open)]="open" [title]="spec().title" [subtitle]="spec().subtitle" [icon]="spec().icon" [accent]="spec().accent" [size]="spec().large ? 'lg' : 'md'" badge="Demo">
      <form [id]="formId" novalidate (submit)="submit($event)">
        <div class="grid" [class.more-open]="showMore()">
          @for (f of visibleFields(); track f.key) {
            <div class="field" [class.choice]="f.kind === 'choice'" [class.wide]="f.wide || f.kind === 'textarea' || f.kind === 'lines' || f.kind === 'toggle'" [class.invalid]="errors()[f.key]" [class.is-more]="f.more">
              @switch (f.kind) {
                @case ('select') {
                  <app-select [label]="f.label + (f.required ? ' *' : '')" [options]="f.options ?? []" [value]="values()[f.key]" (valueChange)="set(f.key, $event)" />
                }
                @case ('choice') {
                  <span class="label" [id]="formId + '-l-' + f.key">{{ f.label }}{{ f.required ? ' *' : '' }}</span>
                  <div class="choices" role="radiogroup" [attr.aria-labelledby]="formId + '-l-' + f.key">
                    @for (o of f.options; track o) {
                      <button type="button" role="radio" [attr.aria-checked]="values()[f.key] === o" [class.on]="values()[f.key] === o" (click)="set(f.key, o)">{{ o }}</button>
                    }
                  </div>
                  @if (f.optionHints?.[values()[f.key]]; as explanation) {
                    <small class="explain">{{ explanation }}</small>
                  }
                }
                @case ('toggle') {
                  <label class="toggle">
                    <span class="switch"><input type="checkbox" [checked]="values()[f.key] === 'si'" (change)="set(f.key, $any($event.target).checked ? 'si' : 'no')" /></span>
                    <span class="toggle-text"><strong>{{ f.label }}</strong>@if (f.hint) {<small>{{ f.hint }}</small>}</span>
                  </label>
                }
                @case ('textarea') {
                  <label class="label" [for]="formId + '-f-' + f.key">{{ f.label }}{{ f.required ? ' *' : '' }}</label>
                  <textarea [id]="formId + '-f-' + f.key" rows="2" [placeholder]="f.placeholder ?? ''" [value]="values()[f.key]" (input)="set(f.key, $any($event.target).value)"></textarea>
                }
                @case ('lines') {
                  <span class="label">{{ f.label }}{{ f.required ? ' *' : '' }}</span>
                  <div class="lines">
                    <div class="line head"><span>Producto</span><span>Cant.</span><span>Costo unit.</span><span></span></div>
                    @for (l of lines(); track $index; let i = $index) {
                      <div class="line">
                        @if (l.isNew) {
                          <input type="text" class="new-name" aria-label="Nombre del producto nuevo" placeholder="Nombre del producto nuevo" maxlength="80" [value]="l.product" (input)="setLine(i, 'product', $any($event.target).value)" />
                        } @else {
                          <app-select label="Producto" [options]="productOptions(f)" [value]="l.product" (valueChange)="chooseProduct(i, $event)" />
                        }
                        <input type="number" min="1" step="1" aria-label="Cantidad" [value]="l.qty" (input)="setLine(i, 'qty', $any($event.target).value)" />
                        <div class="money"><span aria-hidden="true">$</span><input type="number" min="0" aria-label="Costo unitario" [value]="l.cost" (input)="setLine(i, 'cost', $any($event.target).value)" /></div>
                        <button type="button" class="remove" aria-label="Quitar línea" [disabled]="lines().length === 1" (click)="removeLine(i)">×</button>
                      </div>
                    }
                    <button type="button" class="add" [disabled]="lines().length >= 3" (click)="addLine(f.options?.[0] ?? '')">{{ lines().length >= 3 ? 'Máximo 3 productos por compra' : '+ Agregar producto' }}</button>
                    <div class="subtotal"><span>Total de la compra</span><strong>{{ linesTotal() | cop }}</strong></div>
                  </div>
                }
                @default {
                  <label class="label" [for]="formId + '-f-' + f.key">{{ f.label }}{{ f.required ? ' *' : '' }}</label>
                  <div class="control" [class.money]="f.kind === 'money'">
                    @if (f.kind === 'money') { <span aria-hidden="true">$</span> }
                    <input [id]="formId + '-f-' + f.key" [type]="f.kind === 'money' ? 'number' : f.kind" [attr.min]="f.kind === 'money' || f.kind === 'number' ? 0 : null" [attr.list]="f.suggestions ? formId + '-dl-' + f.key : null"
                      [placeholder]="f.placeholder ?? ''" [value]="values()[f.key]" [attr.aria-invalid]="errors()[f.key] ? true : null"
                      (input)="set(f.key, $any($event.target).value)" />
                    @if (f.suggestions) {
                      <datalist [id]="formId + '-dl-' + f.key">@for (s of f.suggestions; track s) {<option [value]="s"></option>}</datalist>
                    }
                  </div>
                }
              }
              @if (errors()[f.key]; as message) {
                <small class="error" role="alert">{{ message }}</small>
              } @else if (f.hint && f.kind !== 'toggle') {
                <small class="hint">{{ f.hint }}</small>
              }
            </div>
          }
          @if (hasMore()) {
            <button type="button" class="more" (click)="showMore.set(!showMore())">{{ showMore() ? '← Volver' : '+ Más datos (opcionales)' }}</button>
          }
        </div>
      </form>
      <ng-container modal-footer>
        <button type="button" class="ghost" (click)="open.set(false)">Cancelar</button>
        <button type="submit" [attr.form]="formId" class="primary">{{ spec().submitLabel }}</button>
      </ng-container>
    </app-modal>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); gap: 14px 16px; padding-top: 6px; }
    .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .field.wide { grid-column: 1 / -1; }
    .label { color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    .control, input, textarea { box-sizing: border-box; }
    input, textarea {
      width: 100%; min-height: 42px; padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: var(--vx-hover);
      color: var(--vx-text); font: inherit; font-weight: 500; transition: border-color 0.3s ease, background 0.3s ease;
    }
    textarea { min-height: 64px; padding: 10px 14px; resize: vertical; line-height: 1.45; }
    input:hover, textarea:hover, input:focus, textarea:focus { border-color: #6b5cff; outline: none; }
    .invalid input, .invalid textarea { border-color: var(--vx-bad); }
    .money { position: relative; }
    .money > span { position: absolute; top: 50%; left: 14px; transform: translateY(-50%); color: var(--vx-muted); font-weight: 600; }
    .money input { padding-left: 28px; }
    small { color: var(--vx-muted); font-size: 12px; line-height: 1.4; }
    .error { color: var(--vx-bad); font-weight: 600; }
    .explain { padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, var(--vx-primary) 10%, transparent); color: var(--vx-text); }

    .choices { display: flex; flex-wrap: wrap; gap: 8px; }
    .choices button {
      min-height: 38px; padding: 0 16px; border: 1px solid var(--vx-border); border-radius: 99px; background: transparent; color: var(--vx-text);
      font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: background 0.3s ease, border-color 0.3s ease, color 0.3s ease;
    }
    .choices button:hover { border-color: #6b5cff; }
    .choices button.on { border-color: transparent; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }

    .toggle { display: flex; align-items: center; gap: 14px; padding: 12px 14px; border: 1px solid var(--vx-border); border-radius: 14px; cursor: pointer; }
    .toggle-text { display: flex; flex-direction: column; gap: 2px; font-size: 14px; }
    .switch { flex: none; }
    .switch input { appearance: none; position: relative; display: block; width: 46px; min-height: 0; height: 26px; margin: 0; padding: 0; border: 0; border-radius: 13px; background: var(--vx-active); cursor: pointer; transition: background 0.35s ease; }
    .switch input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.35s cubic-bezier(0.34, 1.4, 0.5, 1); }
    .switch input:checked { background: linear-gradient(90deg, var(--vx-good), var(--vx-lime)); }
    .switch input:checked::after { transform: translateX(20px); }
    .switch input:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }

    .lines { display: flex; flex-direction: column; gap: 10px; }
    .line { display: grid; grid-template-columns: minmax(0, 1fr) 70px 120px 32px; align-items: end; gap: 8px; }
    .line.head { color: var(--vx-muted); font-size: 12px; font-weight: 600; }
    .line :is(app-select) { --field-height: 44px; }
    .line app-select ::ng-deep .label { display: none; }
    .remove { height: 44px; border: 0; border-radius: 10px; background: transparent; color: var(--vx-muted); font-size: 20px; cursor: pointer; transition: color 0.3s ease; }
    .remove:hover:not(:disabled) { color: var(--vx-bad); }
    .remove:disabled { opacity: 0.3; cursor: default; }
    .more { grid-column: 1 / -1; justify-self: start; padding: 6px 12px; border: 1px dashed var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-primary); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease; }
    .more:hover { border-color: var(--vx-primary); }
    .add { align-self: flex-start; padding: 8px 14px; border: 1px dashed var(--vx-border); border-radius: 10px; background: transparent; color: var(--vx-primary); font: 600 13px Inter, system-ui, sans-serif; cursor: pointer; transition: border-color 0.3s ease, background 0.3s ease; }
    .add:disabled { opacity: 0.55; cursor: default; }
    .add:hover:not(:disabled) { border-color: var(--vx-primary); background: var(--vx-hover); }
    .subtotal { display: flex; justify-content: space-between; align-items: baseline; padding-top: 10px; border-top: 1px solid var(--vx-border); }
    .subtotal strong { font-size: 18px; }

    .ghost, .primary { min-height: 44px; padding: 0 22px; border-radius: 12px; font: 700 14px Inter, system-ui, sans-serif; cursor: pointer; transition: transform 0.3s cubic-bezier(0.22, 0.8, 0.2, 1), border-color 0.3s ease; }
    .ghost { border: 1px solid var(--vx-border); background: transparent; color: var(--vx-text); }
    .ghost:hover { border-color: var(--vx-primary); }
    .primary { border: 0; background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    .primary:hover { transform: translateY(-2px); }
    .primary:active, .ghost:active { transform: scale(0.97); }
    .ghost:focus-visible, .primary:focus-visible, .choices button:focus-visible, .add:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }

    /* Pantallas bajas: las ayudas se ocultan para que el formulario quepa sin scroll. */
    @media (max-height: 800px) {
      .grid { gap: 10px 16px; }
      .hint, .toggle-text small { display: none; }
      .toggle { padding: 7px 12px; }
    }
    @media (max-height: 700px) {
      .grid { gap: 8px 12px; }
      .label { font-size: 12px; }
      input, textarea { min-height: 38px; }
      textarea { min-height: 48px; }
      .explain { display: none; }
      .choices button { min-height: 32px; padding: 0 12px; }
      .subtotal { padding-top: 6px; }
      .add { padding: 5px 12px; }
    }
    @media (max-width: 599px) {
      /* En el celular los datos opcionales reemplazan a los principales, en vez de alargar el formulario. */
      .grid.more-open .field:not(.is-more) { display: none; }
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 10px; }
      .hint { display: none; }
      .field.choice { grid-column: 1 / -1; }
      .line { grid-template-columns: minmax(0, 1fr) 52px 88px 24px; gap: 6px; }
      .line .money { grid-column: auto; }
      .remove { width: 24px; }
      .line.head { display: none; }
    }
    @media (prefers-reduced-motion: reduce) { .primary, .ghost, .choices button, input, textarea { transition: none; } }
  `,
})
export class FormModal {
  /** Cada formulario lleva su propio id: con dos en una pantalla, el botón de enviar debe disparar el suyo. */
  protected readonly formId = `vx-form-${nextFormId++}`;
  readonly open = model(false);
  readonly spec = input.required<FormSpec>();
  readonly submitted = output<{ values: FormValues; lines: FormLine[] }>();

  protected readonly values = signal<FormValues>({});
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly lines = signal<FormLine[]>([]);
  protected readonly showMore = signal(false);
  protected readonly hasMore = computed(() => this.spec().fields.some((f) => f.more));
  protected readonly visibleFields = computed(() => this.spec().fields.filter((f) => !f.more || this.showMore()));
  protected readonly linesTotal = computed(() => this.lines().reduce((sum, l) => sum + l.qty * l.cost, 0));
  private readonly toast = inject(ToastService);

  constructor() {
    // Cada vez que se abre, el formulario parte limpio.
    effect(() => {
      if (!this.open()) return;
      untracked(() => {
        const initial: FormValues = {};
        for (const f of this.spec().fields) {
          initial[f.key] = f.initial ?? (f.kind === 'date' ? localToday() : f.kind === 'toggle' ? 'no' : f.kind === 'select' || f.kind === 'choice' ? (f.options?.[0] ?? '') : '');
        }
        this.values.set(initial);
        this.errors.set({});
        this.showMore.set(false);
        const first = this.spec().fields.find((f) => f.kind === 'lines')?.options?.[0];
        this.lines.set(first ? [{ product: first, qty: 1, cost: 0 }] : []);
      });
    });
  }

  protected set(key: string, value: string): void {
    this.values.update((v) => ({ ...v, [key]: value }));
    if (this.errors()[key]) this.errors.update(({ [key]: _, ...rest }) => rest);
  }

  protected setLine(index: number, field: keyof FormLine, value: string): void {
    this.lines.update((lines) =>
      lines.map((l, i) => (i === index ? { ...l, [field]: field === 'product' ? value : Math.max(0, Number(value) || 0) } : l)),
    );
  }

  /** El primer elemento de la lista abre el campo para escribir un producto nuevo. */
  protected productOptions(field: FormField): readonly string[] {
    return field.allowNew ? [NEW_PRODUCT, ...(field.options ?? [])] : (field.options ?? []);
  }

  protected chooseProduct(index: number, value: string): void {
    if (value === NEW_PRODUCT) this.lines.update((lines) => lines.map((l, i) => (i === index ? { ...l, product: '', isNew: true } : l)));
    else this.setLine(index, 'product', value);
  }

  protected addLine(product: string): void {
    this.lines.update((lines) => [...lines, { product, qty: 1, cost: 0 }]);
  }

  protected removeLine(index: number): void {
    this.lines.update((lines) => lines.filter((_, i) => i !== index));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const errors: Record<string, string> = {};
    for (const f of this.spec().fields) {
      const value = (this.values()[f.key] ?? '').trim();
      if (f.required && f.kind !== 'lines' && !value) errors[f.key] = 'Este dato es obligatorio';
      else if (value && f.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[f.key] = 'Escribe un correo válido';
      else if (value && f.kind === 'money' && Number(value) < 0) errors[f.key] = 'El valor no puede ser negativo';
      else if (f.positive && value && !(Number(value) > 0)) errors[f.key] = 'Escribe un valor mayor que cero';
    }
    const lineField = this.spec().fields.find((f) => f.kind === 'lines');
    if (lineField && !errors[lineField.key]) {
      const lines = this.lines();
      if (lines.some((l) => !l.product.trim())) errors[lineField.key] = 'Escribe el nombre del producto nuevo o elige uno de la lista';
      else if (lines.some((l) => !Number.isInteger(l.qty) || l.qty < 1)) errors[lineField.key] = 'La cantidad debe ser un número entero de 1 en adelante';
      else if (lineField.required && lines.every((l) => l.qty * l.cost <= 0)) errors[lineField.key] = 'Pon el costo de lo que compraste';
    }
    this.errors.set(errors);
    if (Object.keys(errors).length) return;

    this.submitted.emit({ values: this.values(), lines: this.lines() });
    this.toast.success(this.spec().success);
    this.open.set(false);
  }
}
