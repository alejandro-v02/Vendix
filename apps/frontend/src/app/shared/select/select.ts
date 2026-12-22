import { Component, ElementRef, inject, input, model, signal } from '@angular/core';

let nextId = 0;

/** Lista desplegable propia, con teclado, para no depender del estilo del navegador. */
@Component({
  selector: 'app-select',
  host: { '(focusout)': 'onFocusOut($event)' },
  template: `
    <span class="label" [id]="id + '-label'">{{ label() }}</span>
    <button type="button" role="combobox" aria-haspopup="listbox" [attr.aria-expanded]="open()" [attr.aria-controls]="id + '-list'"
      [attr.aria-labelledby]="id + '-label'" [attr.aria-activedescendant]="open() ? id + '-' + cursor() : null"
      (click)="toggle()" (keydown)="onKey($event)">
      <span>{{ value() }}</span>
      <i aria-hidden="true"></i>
    </button>
    <ul role="listbox" [id]="id + '-list'" [class.open]="open()" [class.up]="up()" [attr.aria-labelledby]="id + '-label'">
      @for (option of options(); track option; let i = $index) {
        <li role="option" [id]="id + '-' + i" [class.cursor]="cursor() === i" [attr.aria-selected]="option === value()"
          (mousedown)="$event.preventDefault()" (mouseenter)="cursor.set(i)" (click)="choose(option)">
          {{ option }}
        </li>
      }
    </ul>
  `,
  styles: `
    :host { position: relative; display: flex; flex-direction: column; gap: 6px; }
    .label { color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    button { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: var(--field-height, 44px); padding: 0 14px; border: 1px solid var(--vx-border); border-radius: 12px; background: var(--vx-hover); color: var(--vx-text); font: inherit; font-weight: 500; text-align: left; cursor: pointer; transition: border-color 0.3s ease; }
    button:hover, button:focus-visible, button[aria-expanded='true'] { border-color: #6b5cff; outline: none; }
    button span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    i { flex: none; width: 8px; height: 8px; margin-top: -4px; border-right: 2px solid var(--vx-muted); border-bottom: 2px solid var(--vx-muted); transform: rotate(45deg); transition: transform 0.3s ease; }
    button[aria-expanded='true'] i { transform: translateY(4px) rotate(225deg); }
    ul { position: absolute; top: calc(100% + 6px); right: 0; left: 0; z-index: 20; margin: 0; padding: 6px; border: 1px solid var(--vx-border); border-radius: 14px; background: light-dark(#fff, #252527); box-shadow: 0 18px 40px -16px rgb(3 8 30 / 55%); list-style: none; opacity: 0; visibility: hidden; transform: translateY(-6px); max-height: 0; overflow: hidden; padding-block: 0; border-width: 0; transition: opacity 0.2s ease, transform 0.25s cubic-bezier(0.22, 0.8, 0.2, 1), visibility 0.2s, max-height 0s 0.25s, padding 0s 0.25s, border-width 0s 0.25s; }
    ul.up { top: auto; bottom: calc(var(--field-height, 44px) + 6px); transform: translateY(6px); }
    ul.open { opacity: 1; visibility: visible; transform: none; max-height: 320px; overflow-y: auto; padding-block: 6px; border-width: 1px; transition: opacity 0.2s ease, transform 0.25s cubic-bezier(0.22, 0.8, 0.2, 1), visibility 0.2s; }
    li { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-radius: 9px; font-size: 14px; cursor: pointer; }
    li.cursor { background: linear-gradient(120deg, #2f6bff, #8a4dff); color: #fff; }
    li[aria-selected='true']::after { content: '✓'; font-weight: 700; }
    @media (prefers-reduced-motion: reduce) { ul, i { transition: none; } }
  `,
})
export class Select {
  readonly label = input.required<string>();
  readonly options = input.required<readonly string[]>();
  readonly value = model.required<string>();

  protected readonly id = `vx-select-${nextId++}`;
  protected readonly open = signal(false);
  protected readonly up = signal(false);
  protected readonly cursor = signal(0);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected toggle(): void {
    if (this.open()) {
      this.open.set(false);
      return;
    }
    // Si abajo no hay espacio para la lista, se abre hacia arriba.
    const below = window.innerHeight - this.host.nativeElement.getBoundingClientRect().bottom;
    this.up.set(below < this.options().length * 40 + 30);
    this.cursor.set(Math.max(0, this.options().indexOf(this.value())));
    this.open.set(true);
  }

  protected choose(option: string): void {
    this.value.set(option);
    this.open.set(false);
  }

  protected onKey(event: KeyboardEvent): void {
    const { key } = event;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (!this.open()) return this.toggle();
      const count = this.options().length;
      this.cursor.update((i) => (i + (key === 'ArrowDown' ? 1 : count - 1)) % count);
    } else if ((key === 'Enter' || key === ' ') && this.open()) {
      event.preventDefault();
      this.choose(this.options()[this.cursor()]);
    } else if (key === 'Escape') {
      this.open.set(false);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }
}
