import { Component, DestroyRef, ElementRef, effect, inject, input, model, signal, viewChild } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

let nextId = 0;

/**
 * Ventana modal sobre un `<dialog>` nativo: el navegador se encarga del foco, de la tecla Escape
 * y de dejar el resto de la página inactiva. Tiene vidrio con desenfoque, entra y sale con
 * animación y en el teléfono sube como una hoja desde abajo.
 *
 * Uso: `<app-modal [(open)]="abierto" title="Nuevo cliente">…contenido…<div modal-footer>…</div></app-modal>`
 */
@Component({
  selector: 'app-modal',
  imports: [Icon],
  template: `
    <dialog #dialog [class.shown]="shown()" [class.lg]="size() === 'lg'" [attr.aria-labelledby]="id + '-title'" (cancel)="requestClose($event)" (click)="onBackdrop($event)">
      <div class="sheet" [style.--accent]="accent()">
        <header>
          @if (icon()) {
            <span class="badge" aria-hidden="true"><app-icon [name]="icon()!" [size]="20" /></span>
          }
          <div class="titles">
            <h2 [id]="id + '-title'">{{ title() }}</h2>
            @if (subtitle()) {
              <p>{{ subtitle() }}</p>
            }
          </div>
          @if (badge()) {
            <span class="pill" title="Datos de ejemplo: se conservan solo mientras la página está abierta">{{ badge() }}</span>
          }
          <button type="button" class="close" aria-label="Cerrar" (click)="requestClose()"><app-icon name="close" [size]="18" /></button>
        </header>
        <div class="body"><ng-content /></div>
        <footer><ng-content select="[modal-footer]" /></footer>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      padding: 0; border: 0; background: transparent; color: var(--vx-text); overflow: visible;
      width: min(600px, calc(100vw - 32px)); max-width: none; max-height: none;
    }
    dialog.lg { width: min(940px, calc(100vw - 32px)); }
    dialog::backdrop {
      background: rgb(0 0 0 / 40%); backdrop-filter: blur(14px) saturate(1.1); -webkit-backdrop-filter: blur(14px) saturate(1.1);
      opacity: 0; transition: opacity 0.3s ease;
    }
    dialog.shown::backdrop { opacity: 1; }

    .sheet {
      display: flex; flex-direction: column; max-height: min(94dvh, 800px); box-sizing: border-box; overflow: hidden;
      border-radius: 24px;
      /* Esmerilado denso: casi opaco, con desenfoque fuerte; del fondo solo se intuye el color. */
      background: light-dark(rgb(255 255 255 / 91%), rgb(28 28 31 / 89%));
      backdrop-filter: blur(30px) saturate(1.5); -webkit-backdrop-filter: blur(30px) saturate(1.5);
      border: 1px solid color-mix(in srgb, var(--accent, var(--vx-primary)) 28%, var(--vx-border));
      opacity: 0; transform: translateY(14px) scale(0.97);
      transition: opacity 0.3s ease, transform 0.4s cubic-bezier(0.22, 0.8, 0.2, 1);
    }
    dialog.shown .sheet { opacity: 1; transform: none; }

    header { display: flex; align-items: center; gap: 14px; padding: 22px 24px 16px; }
    .badge {
      display: grid; place-items: center; flex: none; width: 42px; height: 42px; border-radius: 14px; color: #fff;
      background: linear-gradient(135deg, var(--accent, var(--vx-primary)), var(--vx-violet));
    }
    .titles { flex: 1; min-width: 0; }
    .pill { flex: none; padding: 5px 11px; border-radius: 99px; background: color-mix(in srgb, var(--vx-warn) 16%, transparent); color: light-dark(color-mix(in srgb, var(--vx-warn) 60%, #000), var(--vx-warn)); font-size: 11px; font-weight: 700; letter-spacing: 0.03em; white-space: nowrap; }
    h2 { margin: 0; font-size: 20px; letter-spacing: -0.01em; }
    p { margin: 3px 0 0; color: var(--vx-muted); font-size: 13px; }
    .close {
      display: grid; place-items: center; flex: none; width: 36px; height: 36px; padding: 0; border: 1px solid var(--vx-border);
      border-radius: 50%; background: transparent; color: var(--vx-muted); cursor: pointer;
      transition: color 0.3s ease, border-color 0.3s ease, transform 0.35s cubic-bezier(0.22, 0.8, 0.2, 1);
    }
    .close:hover { color: var(--vx-text); border-color: var(--vx-primary); transform: rotate(90deg); }
    .close:focus-visible { outline: 2px solid var(--vx-primary); outline-offset: 2px; }
    .body { flex: 1; min-height: 0; padding: 4px 24px 8px; overflow-y: auto; scrollbar-width: thin; }
    /* Una lista desplegable abierta puede sobresalir del cuerpo sin quedar recortada. */
    :host ::ng-deep .body:has(ul.open) { overflow: visible; }
    footer { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 24px 22px; }
    footer:empty { display: none; }

    @media (max-height: 760px) {
      header { padding: 14px 22px 8px; }
      .badge { width: 36px; height: 36px; border-radius: 12px; }
      h2 { font-size: 18px; }
      p { display: none; }
      footer { padding: 10px 22px 14px; }
    }
    @media (max-width: 599px) {
      dialog { width: 100vw; margin: auto 0 0; }
      .sheet { max-height: 92dvh; border-radius: 24px 24px 0 0; border-bottom: 0; transform: translateY(40px); }
      header { gap: 10px; padding: 14px 18px 8px; }
      .pill, p { display: none; }
      .body { padding-inline: 18px; }
      footer { padding: 12px 18px max(18px, env(safe-area-inset-bottom)); }
      footer > * { flex: 1; }
    }
    @media (prefers-reduced-motion: reduce) { .sheet, dialog::backdrop, .close { transition: none; } }
  `,
})
export class Modal {
  readonly open = model(false);
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly icon = input<IconName>();
  readonly accent = input<string>();
  /** 'lg' es la ventana ancha, para formularios largos repartidos en columnas. */
  readonly size = input<'md' | 'lg'>('md');
  /** Etiqueta junto al título, por ejemplo «Vista previa». */
  readonly badge = input<string>();

  protected readonly id = `vx-modal-${nextId++}`;
  protected readonly shown = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private closing: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open()) {
        clearTimeout(this.closing);
        if (!dialog.open) dialog.showModal();
        document.documentElement.classList.add('vx-locked');
        // Un cuadro después, para que la animación de entrada parta del estado oculto.
        requestAnimationFrame(() => {
          this.shown.set(true);
          // El foco va al primer campo; por defecto el navegador lo dejaría en el botón de cerrar.
          dialog.querySelector<HTMLElement>('.body :is(input, textarea, button):not([disabled])')?.focus({ preventScroll: true });
        });
      } else if (dialog.open) {
        this.shown.set(false);
        this.closing = setTimeout(() => {
          dialog.close();
          document.documentElement.classList.remove('vx-locked');
        }, 280);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.closing);
      document.documentElement.classList.remove('vx-locked');
    });
  }

  protected requestClose(event?: Event): void {
    // Escape: se evita el cierre inmediato del navegador para poder animar la salida.
    event?.preventDefault();
    this.open.set(false);
  }

  protected onBackdrop(event: MouseEvent): void {
    // El clic en el fondo oscuro llega al propio <dialog>, no a su contenido.
    if (event.target === this.dialog().nativeElement) this.open.set(false);
  }
}
