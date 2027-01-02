import { InventoryMovementType } from './inventory-movement.entity';

const POSITIVE_TYPES: readonly InventoryMovementType[] = [
  InventoryMovementType.INITIAL,
  InventoryMovementType.PURCHASE,
  InventoryMovementType.RETURN,
];

export function movementQuantityError(
  type: InventoryMovementType,
  quantity: number,
): string | null {
  if (!Number.isInteger(quantity) || quantity === 0) {
    return 'La cantidad debe ser un número entero distinto de cero';
  }
  if (POSITIVE_TYPES.includes(type) && quantity < 0) {
    return 'La cantidad de este movimiento debe ser positiva';
  }
  if (type === InventoryMovementType.SALE && quantity > 0) {
    return 'La cantidad de una venta debe ser negativa';
  }
  return null;
}
