import { Component, input, output } from '@angular/core';

/** Paginador: anterior, número de página y siguiente. Las páginas cuentan desde 0. */
@Component({
  selector: 'app-pager',
  template: `
    <nav aria-label="Paginación">
      <button type="button" aria-label="Página anterior" [disabled]="page() === 0" (click)="pageChange.emit(page() - 1)">‹</button>
      <span>Página {{ page() + 1 }} de {{ pages() }}</span>
      <button type="button" aria-label="Página siguiente" [disabled]="page() >= pages() - 1" (click)="pageChange.emit(page() + 1)">›</button>
    </nav>
  `,
  styles: `
    nav { display: flex; align-items: center; justify-content: center; gap: 14px; color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    button { width: 34px; height: 34px; border: 1px solid var(--vx-border); border-radius: 50%; background: transparent; color: var(--vx-text); font-size: 18px; line-height: 1; cursor: pointer; transition: background 0.3s ease; }
    button:hover:not(:disabled) { background: var(--vx-active); }
    button:disabled { opacity: 0.35; cursor: default; }
    button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  readonly pageChange = output<number>();
}
