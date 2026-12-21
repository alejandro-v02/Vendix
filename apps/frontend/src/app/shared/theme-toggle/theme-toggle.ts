import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ThemeService } from '../../core/theme/theme.service';

@Component({
  selector: 'app-theme-toggle',
  imports: [MatButtonModule],
  template: `
    <button matIconButton type="button" [attr.aria-label]="label()" (click)="onToggle($event)">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
        stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path [attr.d]="icon()" />
      </svg>
    </button>
  `,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);

  protected onToggle(event: MouseEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.theme.toggle({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  }

  protected readonly label = computed(() =>
    this.theme.mode() === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro',
  );

  // Sol en modo oscuro, luna en modo claro.
  protected readonly icon = computed(() =>
    this.theme.mode() === 'dark'
      ? 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'
      : 'M21 13.5A9 9 0 1 1 10.5 3a7 7 0 0 0 10.5 10.5z',
  );
}
