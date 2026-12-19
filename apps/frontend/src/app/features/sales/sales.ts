import { Component } from '@angular/core';
import { ComingSoon } from '../../shared/coming-soon/coming-soon';

@Component({
  selector: 'app-sales',
  imports: [ComingSoon],
  template: `
    <app-coming-soon
      heading="Vende en segundos"
      description="Arma la venta, elige cómo te pagan y el inventario se actualiza solo."
    />
  `,
})
export class Sales {}
