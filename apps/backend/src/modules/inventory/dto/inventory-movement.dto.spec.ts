import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { InventoryMovementType } from '../inventory-movement.entity';
import {
  CreateInventoryMovementDto,
  InventoryStockQuery,
  ListInventoryMovementsQuery,
} from './inventory-movement.dto';

describe('DTO de movimientos de inventario', () => {
  it('convierte cantidades y filtros numéricos desde texto', () => {
    const movement = plainToInstance(CreateInventoryMovementDto, {
      variantId: '11111111-1111-4111-8111-111111111111',
      type: InventoryMovementType.SALE,
      quantity: '-3',
    });
    const query = plainToInstance(ListInventoryMovementsQuery, {
      page: '2',
      limit: '10',
      type: 'SALE',
    });

    expect(movement.quantity).toBe(-3);
    expect(validateSync(movement)).toHaveLength(0);
    expect(query).toMatchObject({ page: 2, limit: 10 });
    expect(validateSync(query)).toHaveLength(0);
  });

  it('rechaza tipo, cantidad y costo mal formados', () => {
    const dto = plainToInstance(CreateInventoryMovementDto, {
      variantId: 'bad-id',
      type: 'UNKNOWN',
      quantity: '1.5',
      unitCost: -1,
    });
    expect(validateSync(dto).length).toBeGreaterThanOrEqual(4);
  });

  it('valida paginación y búsqueda del inventario', () => {
    const dto = plainToInstance(InventoryStockQuery, {
      page: '0',
      limit: '51',
      search: 'x'.repeat(101),
    });
    expect(validateSync(dto).length).toBeGreaterThanOrEqual(3);
  });
});
