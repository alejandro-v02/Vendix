import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { BusinessContext } from '../businesses/business-context';
import { BusinessRole } from '../businesses/business-membership.entity';
import { Category } from './category.entity';
import { ProductVariant } from './product-variant.entity';
import { Product } from './product.entity';
import { ProductsService } from './products.service';
import { ProductVariantView } from './product-variant.view';
import { ProductVariantsService } from './product-variants.service';
import { InventoryMovementsService } from './inventory-movements.service';

const BUSINESS = '11111111-1111-4111-8111-111111111111';
const owner = { businessId: BUSINESS, role: BusinessRole.OWNER };
const employee = { businessId: BUSINESS, role: BusinessRole.EMPLOYEE };

const row = (extra: Partial<Product> = {}) => ({
  id: 'p1',
  businessId: BUSINESS,
  name: 'Gaseosa',
  description: null,
  categoryId: null,
  price: 2500,
  cost: 1800,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...extra,
});

const variant = (extra: Partial<ProductVariant> = {}) => ({
  id: 'v1',
  businessId: BUSINESS,
  productId: 'p1',
  name: 'Único',
  sku: null,
  barcode: null,
  price: null,
  cost: null,
  minStock: 0,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...extra,
});

function setup() {
  const products = {
    findAndCount: jest.fn().mockResolvedValue([[row()], 1]),
    findOne: jest.fn().mockResolvedValue(row()),
    create: jest.fn((data: object) => data),
    save: jest.fn((p: Product) => Promise.resolve({ ...row(), ...p })),
    softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const variants = {
    create: jest.fn((data: object) => data),
    save: jest.fn((value: ProductVariant) =>
      Promise.resolve({ ...variant(), ...value }),
    ),
  };
  const categories = { findOne: jest.fn().mockResolvedValue(null) };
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
  const productVariants = {
    listForProducts: jest.fn((_context: BusinessContext, rows: Product[]) =>
      Promise.resolve(
        new Map<string, ProductVariantView[]>(rows.map((p) => [p.id, []])),
      ),
    ),
  };
  const movements = {
    recordWithManager: jest.fn().mockResolvedValue(undefined),
  };
  const service = new ProductsService(
    products as unknown as Repository<Product>,
    categories as unknown as Repository<Category>,
    productVariants as unknown as ProductVariantsService,
    movements as unknown as InventoryMovementsService,
    dataSource as unknown as DataSource,
  );
  return {
    products,
    variants,
    categories,
    productVariants,
    movements,
    dataSource,
    service,
  };
}

describe('ProductsService', () => {
  it('el costo solo llega a quien tiene costs.view', async () => {
    const { service } = setup();
    expect((await service.get(owner, 'p1')).cost).toBe(1800);
    const seen = await service.get(employee, 'p1');
    expect(seen.price).toBe(2500);
    expect('cost' in seen).toBe(false);
  });

  it('el listado también oculta el costo y calcula las páginas', async () => {
    const { products, service } = setup();
    products.findAndCount.mockResolvedValue([[row()], 25]);
    const page = await service.list(employee, { page: 2, limit: 12 });
    expect(page).toMatchObject({ total: 25, page: 2, limit: 12, pages: 3 });
    expect('cost' in page.items[0]).toBe(false);
    expect(products.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 12, take: 12 }),
    );
  });

  it('el listado siempre filtra por negocio y aplica búsqueda y filtros', async () => {
    const { products, service } = setup();
    await service.list(owner, {
      search: '50%',
      categoryId: 'c1',
      active: false,
    });
    const [options] = products.findAndCount.mock.calls[0] as [
      { where: Record<string, unknown> },
    ];
    expect(options.where).toMatchObject({
      businessId: BUSINESS,
      categoryId: 'c1',
      isActive: false,
    });
    // El comodín % de la búsqueda se escapa para que sea texto literal.
    expect(JSON.stringify(options.where.name)).toContain('50\\\\%');
  });

  it('quien no ve costos tampoco puede fijarlos', async () => {
    const { products, service } = setup();
    await expect(
      service.create(employee, 'user', { name: 'X', price: 1, cost: 1 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.update(employee, 'p1', { cost: 5 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(products.save).not.toHaveBeenCalled();
  });

  it('crea el producto y su variante Único en la misma transacción', async () => {
    const { products, variants, dataSource, service } = setup();
    const created = await service.create(owner, 'user', {
      name: 'Agua',
      price: 1000,
    });
    expect(products.save).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: BUSINESS,
        cost: 0,
        isActive: true,
        categoryId: null,
      }),
    );
    expect(variants.save).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: BUSINESS,
        productId: 'p1',
        name: 'Único',
        sku: null,
        barcode: null,
        price: null,
        cost: null,
        minStock: 0,
      }),
    );
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(created.variants).toHaveLength(1);
    expect(created.variants[0].effectivePrice).toBe(1000);
  });

  it('registra el stock inicial junto con el producto y su variante', async () => {
    const { movements, service, dataSource } = setup();
    const created = await service.create(owner, 'user', {
      name: 'Harina',
      price: 2000,
      initialStock: 8,
    });
    expect(movements.recordWithManager).toHaveBeenCalledWith(
      expect.anything(),
      owner,
      'user',
      {
        variantId: 'v1',
        type: 'INITIAL',
        quantity: 8,
      },
    );
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(created.stock).toBe(8);
    expect(created.variants[0].stock).toBe(8);
  });

  it('devuelve el costo efectivo de variante solo con permiso', async () => {
    const { productVariants, service } = setup();
    const dates = { createdAt: new Date(), updatedAt: new Date() };
    const visibleVariant: ProductVariantView = {
      id: 'v1',
      productId: 'p1',
      name: 'Único',
      sku: null,
      barcode: null,
      price: 3000,
      effectivePrice: 3000,
      effectiveCost: 1900,
      stock: 0,
      minStock: 0,
      isActive: true,
      ...dates,
    };
    const hiddenVariant: ProductVariantView = {
      id: 'v1',
      productId: 'p1',
      name: 'Único',
      sku: null,
      barcode: null,
      price: 3000,
      effectivePrice: 3000,
      stock: 0,
      minStock: 0,
      isActive: true,
      ...dates,
    };
    productVariants.listForProducts
      .mockResolvedValueOnce(new Map([['p1', [visibleVariant]]]))
      .mockResolvedValueOnce(new Map([['p1', [hiddenVariant]]]));
    const visible = await service.get(owner, 'p1');
    expect(visible.variants[0]).toMatchObject({
      effectivePrice: 3000,
      effectiveCost: 1900,
    });
    const hidden = await service.get(employee, 'p1');
    expect('effectiveCost' in hidden.variants[0]).toBe(false);
  });

  it('si falla la variante, la creación transaccional falla', async () => {
    const { variants, dataSource, service } = setup();
    variants.save.mockRejectedValue(new Error('fallo de variante'));
    await expect(
      service.create(owner, 'user', { name: 'Agua', price: 1000 }),
    ).rejects.toThrow('fallo de variante');
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
  });

  it('rechaza una categoría que no es de este negocio', async () => {
    const { products, service } = setup();
    await expect(
      service.create(owner, 'user', {
        name: 'X',
        price: 1,
        categoryId: 'ajena',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(products.save).not.toHaveBeenCalled();
  });

  it('actualiza solo lo que llega y permite quitar la categoría', async () => {
    const { products, service } = setup();
    products.findOne.mockResolvedValue(row({ categoryId: 'c1' }));
    await service.update(owner, 'p1', { categoryId: null, price: 3000 });
    expect(products.save).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Gaseosa',
        price: 3000,
        categoryId: null,
      }),
    );
  });

  it('un producto ajeno responde 404', async () => {
    const { products, service } = setup();
    products.findOne.mockResolvedValue(null);
    await expect(service.get(owner, 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.update(owner, 'x', { price: 1 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    products.softDelete.mockResolvedValue({ affected: 0 });
    await expect(service.remove(owner, 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
