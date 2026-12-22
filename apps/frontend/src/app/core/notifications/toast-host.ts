import { Component, inject } from '@angular/core';
import { Icon } from '../../shared/icon/icon';
import { ToastService } from './toast.service';

/**
 * Pinta los avisos en la esquina inferior derecha (centrados en móvil). Cada aviso es un panel
 * esmerilado con una línea que se agota y se desvanece al irse, sin saltos.
 */
@Component({
  selector: 'app-toast-host',
  imports: [Icon],
  template: `
    <div class="stack" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="t.kind" [class.leaving]="t.leaving" [attr.role]="t.kind === 'error' ? 'alert' : 'status'" [style.--time]="t.duration + 'ms'">
          <span class="dot" aria-hidden="true"></span>
          <span class="msg">{{ t.message }}</span>
          <button type="button" aria-label="Cerrar aviso" (click)="toast.dismiss(t.id)"><app-icon name="close" [size]="16" /></button>
          <span class="line" aria-hidden="true"></span>
        </div>
      }
    </div>
  `,
  styles: `
    :host { position: fixed; right: 32px; bottom: 28px; z-index: 2000; pointer-events: none; }
    .stack { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
    .toast {
      --a: var(--vx-primary); --b: var(--vx-violet);
      position: relative; overflow: hidden; display: flex; align-items: center; gap: 14px;
      min-width: 300px; max-width: min(460px, calc(100vw - 32px)); padding: 12px 12px 16px 18px;
      border: 1px solid color-mix(in srgb, var(--a) 70%, transparent); border-radius: 20px;
      background: light-dark(rgb(255 255 255 / 62%), rgb(28 28 31 / 52%));
      -webkit-backdrop-filter: blur(26px) saturate(1.7); backdrop-filter: blur(26px) saturate(1.7);
      color: var(--vx-text); font-size: 14px; pointer-events: auto;
      opacity: 1; transform: none;
      transition: opacity 0.38s cubic-bezier(0.4, 0, 0.6, 1), transform 0.38s cubic-bezier(0.4, 0, 0.6, 1);
      animation: enter 0.28s cubic-bezier(0, 0, 0.2, 1) backwards;
    }
    .toast.success { --a: var(--vx-good); --b: var(--vx-lime); }
    .toast.error { --a: var(--vx-bad); --b: color-mix(in srgb, var(--vx-bad) 70%, #7a0010); }
    .toast.leaving { opacity: 0; transform: translateY(14px) scale(0.96); pointer-events: none; }
    .dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: linear-gradient(135deg, var(--a), var(--b)); }
    .msg { flex: 1; line-height: 1.4; }
    button { flex: none; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--vx-muted); cursor: pointer; transition: background 0.3s ease, color 0.3s ease, transform 0.3s ease; }
    button:hover { background: var(--vx-hover); color: var(--vx-text); transform: rotate(90deg); }
    button:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .line { position: absolute; right: 0; bottom: 0; left: 0; height: 4px; background: linear-gradient(90deg, var(--a), var(--b)); transform-origin: left center; animation: drain var(--time) linear forwards; }
    @keyframes enter { from { opacity: 0; transform: scale(0.8); } }
    @keyframes drain { to { transform: scaleX(0); } }
    @media (max-width: 599px) {
      :host { right: 16px; bottom: 16px; left: 16px; }
      .stack { align-items: stretch; }
      .toast { min-width: 0; max-width: none; }
    }
    @media (prefers-reduced-motion: reduce) { .toast { animation: none; transition: opacity 0.2s ease; } .line { animation: none; transform: scaleX(0.5); } .toast.leaving { transform: none; } }
  `,
})
export class ToastHost {
  protected readonly toast = inject(ToastService);
}
