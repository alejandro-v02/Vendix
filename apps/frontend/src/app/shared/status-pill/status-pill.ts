import { Component, input } from '@angular/core';

export type Tone = 'good' | 'warn' | 'bad' | 'neutral';

/** Etiqueta de estado. El color nunca es lo único que informa: siempre lleva texto. */
@Component({
  selector: 'app-status-pill',
  template: '<ng-content />',
  host: { '[attr.data-tone]': 'tone()' },
  styles: `
    :host {
      --tone: var(--vx-muted);
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 99px;
      background: color-mix(in srgb, var(--tone) 16%, transparent);
      /* En el tema claro el texto se oscurece un poco para que siga siendo legible sobre colores vivos. */
      color: light-dark(color-mix(in srgb, var(--tone) 62%, #000), var(--tone));
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }
    :host([data-tone='good']) { --tone: var(--vx-good); }
    :host([data-tone='warn']) { --tone: var(--vx-warn); }
    :host([data-tone='bad']) { --tone: var(--vx-bad); }
  `,
})
export class StatusPill {
  readonly tone = input<Tone>('neutral');
}
