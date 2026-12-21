import { computed, effect, inject, Injectable, Signal, signal, untracked, WritableSignal } from '@angular/core';

/** El resultado que se eligió en el buscador, para resaltarlo en su módulo. */
@Injectable({ providedIn: 'root' })
export class SearchFocus {
  private readonly target = signal<{ path: string; key: string } | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(path: string, key: string): void {
    clearTimeout(this.timer);
    this.target.set({ path, key });
    this.timer = setTimeout(() => this.target.set(null), 3500);
  }

  /** Lo que hay que resaltar en la pantalla indicada. */
  found(path: string): Signal<string | null> {
    return computed(() => (this.target()?.path === path ? this.target()!.key : null));
  }
}

/** Para listas paginadas: además de resaltar, salta a la página donde está. */
export function injectFound<T>(
  path: string,
  list: () => readonly T[],
  key: (item: T) => string,
  pageSize: Signal<number>,
  page: WritableSignal<number>,
  reset?: () => void,
): Signal<string | null> {
  const found = inject(SearchFocus).found(path);
  effect(() => {
    const target = found();
    if (!target) return;
    untracked(() => {
      reset?.();
      const index = list().findIndex((item) => key(item) === target);
      if (index >= 0) page.set(Math.floor(index / pageSize()));
    });
  });
  return found;
}
