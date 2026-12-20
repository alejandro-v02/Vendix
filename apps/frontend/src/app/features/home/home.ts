import { Component } from '@angular/core';
import { ComingSoon } from '../../shared/coming-soon/coming-soon';
import { SystemStatus } from './system-status/system-status';

@Component({
  selector: 'app-home',
  imports: [ComingSoon, SystemStatus],
  template: `
    <app-coming-soon
      heading="Tu resumen llegará aquí"
      description="Ventas, ganancias y productos con poco stock, de un solo vistazo."
    />
    <app-system-status />
  `,
})
export class Home {}
