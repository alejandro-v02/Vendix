import { Component, input } from '@angular/core';

/** Línea de contexto de una página, con las acciones principales a la derecha. */
@Component({
  selector: 'app-page-header',
  template: `
    <div class="header">
      <p>{{ description() }}</p>
      <div class="actions"><ng-content /></div>
    </div>
  `,
  styles: `
    .header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 16px; margin-bottom: 20px; }
    p { margin: 0; max-width: 60ch; color: var(--vx-muted); line-height: 1.5; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  `,
})
export class PageHeader {
  readonly description = input.required<string>();
}
