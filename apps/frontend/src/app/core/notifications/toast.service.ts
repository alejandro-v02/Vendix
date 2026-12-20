import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Avisos breves. Los errores duran más porque suelen pedir una acción. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.show(message, 'vx-toast-success', 3500);
  }

  error(message: string): void {
    this.show(message, 'vx-toast-error', 7000);
  }

  info(message: string): void {
    this.show(message, 'vx-toast-info', 4500);
  }

  private show(message: string, kind: string, duration: number): void {
    this.snackBar.open(message, 'Cerrar', {
      duration,
      panelClass: ['vx-toast', kind],
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
    });
  }
}
