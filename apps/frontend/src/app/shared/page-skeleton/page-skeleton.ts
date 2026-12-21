import { Component, computed, input } from '@angular/core';
import { Skeleton } from '../skeleton/skeleton';

type Layout = 'dashboard' | 'grid' | 'list';

const LAYOUTS: Record<string, Layout> = {
  inicio: 'dashboard',
  reportes: 'dashboard',
  gastos: 'dashboard',
  inventario: 'list',
  usuarios: 'list',
  configuracion: 'list',
};

/** Esqueleto de carga con la forma aproximada de cada pantalla. */
@Component({
  selector: 'app-page-skeleton',
  imports: [Skeleton],
  host: { role: 'status', 'aria-label': 'Cargando' },
  template: `
    <div class="title">
      <app-skeleton width="220px" height="28px" />
      <app-skeleton width="130px" height="38px" radius="12px" />
    </div>
    <div class="body" [class]="layout()">
      @for (block of blocks(); track $index) {
        <app-skeleton height="auto" radius="18px" />
      }
    </div>
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; gap: 18px; height: 100%; min-height: 0; animation: vx-fade 0.2s ease; }
    .title { display: flex; justify-content: space-between; align-items: center; }
    .body { display: grid; flex: 1; gap: 16px; min-height: 0; }
    .dashboard { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: minmax(0, 1fr) minmax(0, 2.2fr); }
    .dashboard > :nth-child(n + 5) { grid-column: span 2; }
    .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); }
    .list { grid-template-columns: minmax(0, 1fr); grid-auto-rows: minmax(0, 1fr); gap: 10px; }
    @keyframes vx-fade { from { opacity: 0; } }
    @media (max-width: 899px) { .body { min-height: 420px; } .dashboard, .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `,
})
export class PageSkeleton {
  readonly path = input('');
  protected readonly layout = computed<Layout>(() => LAYOUTS[this.path()] ?? 'grid');
  protected readonly blocks = computed(() => Array(this.layout() === 'dashboard' ? 6 : this.layout() === 'grid' ? 12 : 7));
}
