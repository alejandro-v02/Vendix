import { Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-loading',
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="loading" role="status">
      <mat-progress-spinner mode="indeterminate" [diameter]="28" aria-hidden="true" />
      <span>{{ label() }}</span>
    </div>
  `,
  styles: `
    .loading { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 32px; color: var(--vx-muted); font-weight: 600; }
  `,
})
export class Loading {
  readonly label = input('Cargando…');
}
