import { InventoryMovementType as Type } from './inventory-movement.entity';
import { movementQuantityError } from './inventory-movement.rules';

describe('Reglas de cantidad de movimientos', () => {
  it.each([Type.INITIAL, Type.PURCHASE, Type.RETURN])(
    '%s solo admite entradas positivas',
    (type) => {
      expect(movementQuantityError(type, 2)).toBeNull();
      expect(movementQuantityError(type, -2)).toContain('positiva');
    },
  );

  it('una venta solo admite salidas negativas', () => {
    expect(movementQuantityError(Type.SALE, -2)).toBeNull();
    expect(movementQuantityError(Type.SALE, 2)).toContain('negativa');
  });

  it('un ajuste admite ambos signos, pero ningún movimiento admite cero o fracciones', () => {
    expect(movementQuantityError(Type.ADJUSTMENT, -2)).toBeNull();
    expect(movementQuantityError(Type.ADJUSTMENT, 2)).toBeNull();
    for (const type of Object.values(Type)) {
      expect(movementQuantityError(type, 0)).toContain('distinto de cero');
    }
    expect(movementQuantityError(Type.SALE, 1.5)).toContain('entero');
  });
});
