import { Injectable, signal } from '@angular/core';

/** Estado del menú lateral en pantallas pequeñas, donde se abre como panel. */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly open = signal(false);

  readonly sidebarOpen = this.open.asReadonly();

  toggle(): void {
    this.open.update((value) => !value);
  }

  close(): void {
    this.open.set(false);
  }
}
