import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
  /** Milisegundos que dura en pantalla; la línea que se agota usa el mismo valor. */
  duration: number;
  /** Se está despidiendo: el aviso se desvanece antes de retirarse. */
  leaving: boolean;
}

/** Cuánto tarda el desvanecimiento de salida; debe coincidir con la transición del componente. */
export const TOAST_LEAVE_MS = 380;
const MAX_VISIBLE = 3;

/**
 * Avisos breves. Los errores duran más porque suelen pedir una acción. Los pinta `ToastHost`
 * (un componente propio, sin Material) para controlar la animación de entrada y de salida.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly list = signal<Toast[]>([]);
  readonly toasts = this.list.asReadonly();
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  success(message: string): void {
    this.show(message, 'success', 3500);
  }

  error(message: string): void {
    this.show(message, 'error', 5500);
  }

  info(message: string): void {
    this.show(message, 'info', 4000);
  }

  /** Cierra un aviso con el desvanecimiento de salida. */
  dismiss(id: number): void {
    const toast = this.list().find((t) => t.id === id);
    if (!toast || toast.leaving) return;
    clearTimeout(this.timers.get(id));
    this.list.update((all) => all.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    this.timers.set(id, setTimeout(() => this.remove(id), TOAST_LEAVE_MS));
  }

  private show(message: string, kind: ToastKind, duration: number): void {
    const id = this.nextId++;
    // Si ya hay varios, el más antiguo se va para no llenar la pantalla.
    const live = this.list().filter((t) => !t.leaving);
    if (live.length >= MAX_VISIBLE) this.dismiss(live[0].id);
    this.list.update((all) => [...all, { id, message, kind, duration, leaving: false }]);
    this.timers.set(id, setTimeout(() => this.dismiss(id), duration));
  }

  private remove(id: number): void {
    this.timers.delete(id);
    this.list.update((all) => all.filter((t) => t.id !== id));
  }
}
