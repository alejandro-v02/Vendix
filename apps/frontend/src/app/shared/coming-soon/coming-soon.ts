import { Component, input } from '@angular/core';

/** Tarjeta para módulos que todavía no existen. Se retira cuando llega cada módulo. */
@Component({
  selector: 'app-coming-soon',
  template: `
    <section class="card vx-glass">
      <h2>{{ heading() }}</h2>
      <p>{{ description() }}</p>
      <span class="pill">Muy pronto</span>
    </section>
  `,
  styles: `
    .card {
      box-sizing: border-box;
      width: min(100%, 640px);
      margin: 6vh auto 0;
      padding: clamp(24px, 5vw, 48px);
      text-align: center;
    }
    h2 {
      margin: 0 0 12px;
      font-size: clamp(22px, 4vw, 30px);
      text-wrap: balance;
    }
    p {
      margin: 0 0 24px;
      color: var(--vx-muted);
      line-height: 1.6;
    }
    .pill {
      display: inline-block;
      padding: 8px 18px;
      border: 1px solid var(--vx-border);
      border-radius: 99px;
      color: var(--vx-good);
      font-weight: 700;
    }
  `,
})
export class ComingSoon {
  readonly heading = input.required<string>();
  readonly description = input.required<string>();
}
