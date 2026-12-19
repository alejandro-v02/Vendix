import { Component } from '@angular/core';
import { ComingSoon } from '../../shared/coming-soon/coming-soon';

@Component({
  selector: 'app-home',
  imports: [ComingSoon],
  template: `
    <app-coming-soon
      heading="Tu resumen llegará aquí"
      description="Ventas, ganancias y productos con poco stock, de un solo vistazo."
    />
  `,
})
export class Home {}
