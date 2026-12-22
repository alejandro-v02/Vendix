import { Component, input, output } from '@angular/core';

/** Paginador: anterior, número de página y siguiente. Las páginas cuentan desde 0. */
@Component({
  selector: 'app-pager',
  template: `
    <nav aria-label="Paginación">
      <button type="button" class="prev" aria-label="Página anterior" [disabled]="page() === 0" (click)="pageChange.emit(page() - 1)"><span>‹</span></button>
      <span>Página {{ page() + 1 }} de {{ pages() }}</span>
      <button type="button" class="next" aria-label="Página siguiente" [disabled]="page() >= pages() - 1" (click)="pageChange.emit(page() + 1)"><span>›</span></button>
    </nav>
  `,
  styles: `
    nav { display: flex; align-items: center; justify-content: center; gap: 14px; color: var(--vx-muted); font-size: 13px; font-weight: 600; }
    button {
      position: relative; display: grid; place-items: center; width: 34px; height: 34px; padding: 0;
      border: 1px solid var(--vx-border); border-radius: 50%; background: transparent; color: var(--vx-text);
      font-size: 18px; line-height: 1; cursor: pointer;
      transition: transform 0.35s cubic-bezier(0.22, 0.8, 0.2, 1), color 0.35s ease;
    }
    /* Borde con degradado: un degradado no se anima, así que aparece con la opacidad. */
    button::before {
      content: ''; position: absolute; inset: -1px; padding: 2px; border-radius: inherit; pointer-events: none;
      background: linear-gradient(135deg, var(--vx-primary), var(--vx-violet));
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor; mask-composite: exclude;
      opacity: 0; transition: opacity 0.4s ease;
    }
    button span { transition: transform 0.35s cubic-bezier(0.22, 0.8, 0.2, 1); }
    button:hover:not(:disabled) { transform: translateY(-1px); color: var(--vx-primary); }
    button:hover:not(:disabled)::before { opacity: 1; }
    .prev:hover:not(:disabled) span { transform: translateX(-2px); }
    .next:hover:not(:disabled) span { transform: translateX(2px); }
    button:active:not(:disabled) { transform: scale(0.94); transition-duration: 0.12s; }
    button:disabled { opacity: 0.35; cursor: default; }
    button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) {
      button, button::before, button span { transition: none; }
      button:hover:not(:disabled), button:hover:not(:disabled) span { transform: none; }
    }
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  readonly pageChange = output<number>();
}
