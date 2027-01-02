import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { BusinessRole } from '../businesses/business-membership.entity';
import {
  InventoryMovement,
  InventoryMovementType as Type,
} from './inventory-movement.entity';
import { InventoryMovementsService } from './inventory-movements.service';
import { ProductVariant } from './product-variant.entity';
import { Product } from './product.entity';

const BUSINESS = '11111111-1111-4111-8111-111111111111';
const USER = '33333333-3333-4333-8333-333333333333';
const owner = { businessId: BUSINESS, role: BusinessRole.OWNER };
const employee = { businessId: BUSINESS, role: BusinessRole.EMPLOYEE };

function setup(currentStock = 5) {
  const variant = {
    id: 'v1',
    businessId: BUSINESS,
    productId: 'p1',
    name: 'M / Rojo',
  };
  const product = { id: 'p1', name: 'Camisa' };
  const sumQuery = {
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getRawOne: jest.fn().mockResolvedValue({ stock: String(currentStock) }),
    addSelect: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn().mockResolvedValue([]),
  };
  const variants = {
    findOne: jest.fn().mockResolvedValue(variant),
  };
  const products = {
    findOne: jest.fn().mockResolvedValue(product),
  };
  const movements = {
    createQueryBuilder: jest.fn(() => sumQuery),
    create: jest.fn((data: object) => data),
    save: jest.fn((data: object) =>
      Promise.resolve({
        id: 'm1',
        createdAt: new Date(),
        ...data,
      }),
    ),
  };
  const manager = {
    getRepository: jest.fn(
      (
        entity:
          typeof Product | typeof ProductVariant | typeof InventoryMovement,
      ) => {
        if (entity === Product) return products;
        if (entity === ProductVariant) return variants;
        return movements;
      },
    ),
  };
  const dataSource = {
    transaction: jest.fn(
      (run: (transactionManager: typeof manager) => Promise<unknown>) =>
        run(manager),
    ),
  };
  const service = new InventoryMovementsService(
    movements as unknown as Repository<InventoryMovement>,
    variants as unknown as Repository<ProductVariant>,
    dataSource as unknown as DataSource,
  );
  return {
    variants,
    products,
    movements,
    manager,
    sumQuery,
    dataSource,
    service,
  };
}

describe('InventoryMovementsService', () => {
  it('registra una salida atomizada y devuelve el stock resultante', async () => {
    const { service, variants, products, movements, sumQuery } = setup(5);
    const result = await service.record(owner, USER, {
      variantId: 'v1',
      type: Type.SALE,
      quantity: -2,
      unitCost: 1200,
    });

    expect(variants.findOne).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { id: 'v1', businessId: BUSINESS },
        lock: { mode: 'pessimistic_write' },
      }),
    );
    expect(products.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'p1', businessId: BUSINESS },
        lock: { mode: 'pessimistic_write' },
      }),
    );
    expect(sumQuery.where).toHaveBeenCalledWith(
      'movement.business_id = :businessId',
      { businessId: BUSINESS },
    );
    expect(movements.save).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: BUSINESS,
        variantId: 'v1',
        quantity: -2,
        createdBy: USER,
      }),
    );
    expect(result).toMatchObject({
      productName: 'Camisa',
      variantName: 'M / Rojo',
      stock: 3,
      unitCost: 1200,
    });
  });

  it('rechaza salidas que dejarían el stock negativo', async () => {
    const { service, movements } = setup(1);
    await expect(
      service.record(owner, USER, {
        variantId: 'v1',
        type: Type.SALE,
        quantity: -2,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(movements.save).not.toHaveBeenCalled();
  });

  it('rechaza signos incorrectos y ajustes sin razón', async () => {
    const { service, movements } = setup();
    await expect(
      service.record(owner, USER, {
        variantId: 'v1',
        type: Type.PURCHASE,
        quantity: -1,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.record(owner, USER, {
        variantId: 'v1',
        type: Type.ADJUSTMENT,
        quantity: 1,
        reason: '   ',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(movements.save).not.toHaveBeenCalled();
  });

  it('oculta y restringe el costo unitario', async () => {
    const { service } = setup();
    await expect(
      service.record(employee, USER, {
        variantId: 'v1',
        type: Type.PURCHASE,
        quantity: 1,
        unitCost: 900,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const visible = await service.record(owner, USER, {
      variantId: 'v1',
      type: Type.PURCHASE,
      quantity: 1,
      unitCost: 900,
    });
    expect(visible.unitCost).toBe(900);
    const hidden = await service.record(employee, USER, {
      variantId: 'v1',
      type: Type.PURCHASE,
      quantity: 1,
    });
    expect('unitCost' in hidden).toBe(false);
  });

  it('responde 404 si la variante no pertenece al negocio', async () => {
    const { service, variants } = setup();
    variants.findOne.mockResolvedValue(null);
    await expect(
      service.record(owner, USER, {
        variantId: 'ajena',
        type: Type.PURCHASE,
        quantity: 1,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('suma stock por variante en una sola consulta', async () => {
    const { service, sumQuery } = setup();
    sumQuery.getRawMany.mockResolvedValue([{ variantId: 'v1', stock: '7' }]);
    const stock = await service.stocksForVariants(owner, ['v1', 'v2']);
    expect(stock).toEqual(
      new Map([
        ['v1', 7],
        ['v2', 0],
      ]),
    );
    expect(sumQuery.groupBy).toHaveBeenCalledWith('movement.variant_id');
  });
});
