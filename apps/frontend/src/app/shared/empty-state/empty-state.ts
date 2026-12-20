import { Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

/** Lo que se ve cuando todavía no hay datos. La acción principal va como contenido. */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  template: `
    <div class="empty">
      <span class="badge"><app-icon [name]="icon()" [size]="28" /></span>
      <h3>{{ heading() }}</h3>
      @if (description()) {
        <p>{{ description() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    .empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 20px; text-align: center; }
    .badge { display: grid; place-items: center; width: 64px; height: 64px; margin-bottom: 8px; border-radius: 20px; background: var(--vx-hover); color: var(--vx-primary); }
    h3 { margin: 0; font-size: 20px; text-wrap: balance; }
    p { margin: 0 0 12px; max-width: 42ch; color: var(--vx-muted); line-height: 1.6; }
  `,
})
export class EmptyState {
  readonly heading = input.required<string>();
  readonly description = input<string>();
  readonly icon = input<IconName>('inbox');
}
