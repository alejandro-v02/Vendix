import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ToastService } from '../../core/notifications/toast.service';
import { Card } from '../../shared/card/card';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { Loading } from '../../shared/loading/loading';
import { PageHeader } from '../../shared/page-header/page-header';
import { CopPipe } from '../../shared/pipes/cop.pipe';
import { Skeleton } from '../../shared/skeleton/skeleton';
import { StatCard } from '../../shared/stat-card/stat-card';
import { StatusPill } from '../../shared/status-pill/status-pill';

/** Catálogo vivo de los componentes compartidos. No aparece en el menú. */
@Component({
  selector: 'app-guia',
  imports: [MatButtonModule, Card, EmptyState, Loading, PageHeader, CopPipe, Skeleton, StatCard, StatusPill],
  templateUrl: './guia.html',
  styleUrl: './guia.scss',
})
export class Guia {
  protected readonly toast = inject(ToastService);
  protected readonly loading = signal(false);

  protected toggleLoading(): void {
    this.loading.update((value) => !value);
  }
}
