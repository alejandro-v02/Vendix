import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { BusinessRole } from '../businesses/business-membership.entity';
import { ProductVariant } from './product-variant.entity';
import { Product } from './product.entity';
import { ProductVariantsService } from './product-variants.service';

const BUSINESS = '11111111-1111-4111-8111-111111111111';
const owner = { businessId: BUSINESS, role: BusinessRole.OWNER };
const employee = { businessId: BUSINESS, role: BusinessRole.EMPLOYEE };

const product = (extra: Partial<Product> = {}) =>
  ({
    id: 'p1',
    businessId: BUSINESS,
    name: 'Camisa',
    price: 2500,
    cost: 1700,
    ...extra,
  }) as Product;

const variant = (extra: Partial<ProductVariant> = {}) => ({
  id: 'v1',
  businessId: BUSINESS,
  productId: 'p1',
  name: 'M / Rojo',
  sku: 'CAMROJM',
  barcode: '7701234567890',
  price: null,
  cost: null,
  minStock: 0,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...extra,
});

function uniqueError(): QueryFailedError {
  return new QueryFailedError('INSERT', [], {
    code: '23505',
  } as unknown as Error);
}

function setup() {
  const variants = {
    find: jest.fn().mockResolvedValue([variant()]),
    findOne: jest.fn().mockResolvedValue(variant()),
    count: jest.fn().mockResolvedValue(2),
    create: jest.fn((data: object) => data),
    save: jest.fn((row: ProductVariant) =>
      Promise.resolve({ ...variant(), ...row }),
    ),
    softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const products = {
    findOne: jest.fn().mockResolvedValue(product()),
  };
  const manager = {
    getRepository: jest.fn((entity: typeof Product | typeof ProductVariant) =>
      entity === Product ? products : variants,
    ),
  };
  const dataSource = {
    transaction: jest.fn(
      (run: (transactionManager: typeof manager) => Promise<unknown>) =>
        run(manager),
    ),
  };
  const service = new ProductVariantsService(
    variants as unknown as Repository<ProductVariant>,
    products as unknown as Repository<Product>,
    dataSource as unknown as DataSource,
  );
  return { variants, products, manager, dataSource, service };
}

describe('ProductVariantsService', () => {
  it('hereda precio y costo, ocultando el costo sin permiso', async () => {
    const { service } = setup();
    const visible = await service.list(owner, 'p1');
    expect(visible[0]).toMatchObject({
      effectivePrice: 2500,
      effectiveCost: 1700,
    });
    const hidden = await service.list(employee, 'p1');
    expect(hidden[0].effectivePrice).toBe(2500);
    expect('effectiveCost' in hidden[0]).toBe(false);
  });

  it('filtra variantes por negocio y agrupa en una consulta', async () => {
    const { variants, service } = setup();
    const result = await service.listForProducts(owner, [
      product(),
      product({ id: 'p2' }),
    ]);
    const [options] = variants.find.mock.calls[0] as [
      {
        where: { businessId: string };
        order: { createdAt: string; id: string };
      },
    ];
    expect(options.where.businessId).toBe(BUSINESS);
    expect(options.order).toEqual({ createdAt: 'ASC', id: 'ASC' });
    expect(result.get('p1')).toHaveLength(1);
    expect(result.get('p2')).toEqual([]);
  });

  it('rechaza costo para quien no tiene costs.view', async () => {
    const { variants, service } = setup();
    await expect(
      service.create(employee, 'p1', { name: 'S', cost: null }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(variants.save).not.toHaveBeenCalled();
  });

  it('traduce un SKU duplicado a 409', async () => {
    const { variants, service } = setup();
    variants.save.mockRejectedValue(uniqueError());
    await expect(
      service.create(owner, 'p1', { name: 'Grande', sku: 'CAMROJM' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('no muestra productos ajenos y bloquea la última variante', async () => {
    const foreign = setup();
    foreign.products.findOne.mockResolvedValue(null);
    await expect(
      foreign.service.create(owner, 'ajeno', { name: 'S' }),
    ).rejects.toBeInstanceOf(NotFoundException);

    const last = setup();
    last.variants.count.mockResolvedValue(1);
    await expect(last.service.remove(owner, 'p1', 'v1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(last.products.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'p1', businessId: BUSINESS },
        lock: { mode: 'pessimistic_write' },
      }),
    );
    expect(last.variants.softDelete).not.toHaveBeenCalled();
  });

  it('busca SKU normalizado y luego código de barras exacto', async () => {
    const { variants, service } = setup();
    await service.lookup(owner, ' cam rojm ');
    expect(variants.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessId: BUSINESS, sku: 'CAMROJM' },
      }),
    );

    variants.find.mockResolvedValueOnce([]).mockResolvedValueOnce([variant()]);
    const found = await service.lookup(owner, '7701234567890');
    expect(found.productName).toBe('Camisa');
    expect(variants.find).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { businessId: BUSINESS, barcode: '7701234567890' },
      }),
    );
  });
});
