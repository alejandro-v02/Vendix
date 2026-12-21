import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'vendix.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<ThemeMode>(this.initialMode());

  readonly mode = this.current.asReadonly();

  constructor() {
    this.apply(this.current());
  }

  /**
   * Cambia de tema. Si el navegador lo permite, el nuevo tema se revela como una
   * onda circular que nace en `origin` (normalmente el botón que se pulsó).
   */
  toggle(origin?: { x: number; y: number }): void {
    const next: ThemeMode = this.current() === 'dark' ? 'light' : 'dark';
    const change = () => {
      this.current.set(next);
      this.apply(next);
    };
    this.save(next);

    const doc = this.document as Document & {
      startViewTransition?: (callback: () => void) => unknown;
    };
    const view = this.document.defaultView;
    const reduced = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduced || !view) {
      change();
      return;
    }

    const x = origin?.x ?? view.innerWidth / 2;
    const y = origin?.y ?? view.innerHeight / 2;
    // Radio hasta la esquina más lejana: la onda siempre cubre toda la pantalla.
    const radius = Math.hypot(Math.max(x, view.innerWidth - x), Math.max(y, view.innerHeight - y));
    const style = this.document.documentElement.style;
    style.setProperty('--vx-wave-x', `${x}px`);
    style.setProperty('--vx-wave-y', `${y}px`);
    style.setProperty('--vx-wave-r', `${radius}px`);
    doc.startViewTransition(change);
  }

  private apply(mode: ThemeMode): void {
    this.document.documentElement.dataset['theme'] = mode;
  }

  /** Primero la elección guardada; si no hay, la preferencia del sistema. */
  private initialMode(): ThemeMode {
    const saved = this.read();
    if (saved) return saved;
    const prefersDark = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  // El almacenamiento puede estar bloqueado (modo privado); no debe romper la app.
  private read(): ThemeMode | null {
    try {
      const value = this.document.defaultView?.localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  private save(mode: ThemeMode): void {
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Sin almacenamiento la elección dura solo esta sesión.
    }
  }
}
