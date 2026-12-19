import { Component } from '@angular/core';
import { ComingSoon } from '../../shared/coming-soon/coming-soon';

@Component({
  selector: 'app-inventory',
  imports: [ComingSoon],
  template: `
    <app-coming-soon
      heading="Tu inventario, siempre al día"
      description="Productos, tallas, colores y avisos antes de quedarte sin stock."
    />
  `,
})
export class Inventory {}
