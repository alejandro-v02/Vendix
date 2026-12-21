import { Component, input } from '@angular/core';

/** Superficie de vidrio con encabezado opcional. `flush` quita el relleno (para tablas). */
@Component({
  selector: 'app-card',
  template: `
    <section class="vx-glass card" [class.flush]="flush()">
      @if (heading()) {
        <header>
          <div>
            <h3>{{ heading() }}</h3>
            @if (subtitle()) {
              <p>{{ subtitle() }}</p>
            }
          </div>
          <ng-content select="[card-actions]" />
        </header>
      }
      <ng-content />
    </section>
  `,
  styles: `
    :host { display: block; }
    .card { box-sizing: border-box; padding: 22px; border-color: color-mix(in srgb, var(--accent, var(--vx-primary)) 24%, var(--vx-border)); }
    .card.flush { padding: 0; overflow: hidden; }
    header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .flush header { margin: 0; padding: 22px 22px 16px; }
    h3 { margin: 0; font-size: 17px; }
    p { margin: 4px 0 0; color: var(--vx-muted); font-size: 13px; }

    @media (min-width: 900px) {
      :host { display: flex; flex-direction: column; min-height: 0; }
      .card { display: flex; flex: 1; flex-direction: column; min-height: 0; }
    }
    @media (min-width: 900px) and (max-height: 760px) {
      .card { padding: 16px; }
      .card.flush { padding: 0; }
      header { margin-bottom: 6px; }
      h3 { font-size: 15px; }
      p { display: none; }
      .flush header { padding: 12px 16px 8px; }
    }
  `,
})
export class Card {
  readonly heading = input<string>();
  readonly subtitle = input<string>();
  readonly flush = input(false);
}
