import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { BusinessRole } from '../businesses/business-membership.entity';
import { Category } from './category.entity';
import { Product } from './product.entity';
import { ProductsService } from './products.service';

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

function setup() {
  const products = {
    findAndCount: jest.fn().mockResolvedValue([[row()], 1]),
    findOne: jest.fn().mockResolvedValue(row()),
    create: jest.fn((data: object) => data),
    save: jest.fn((p: Product) => Promise.resolve({ ...row(), ...p })),
    softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const categories = { findOne: jest.fn().mockResolvedValue(null) };
  const service = new ProductsService(
    products as unknown as Repository<Product>,
    categories as unknown as Repository<Category>,
  );
  return { products, categories, service };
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
      service.create(employee, { name: 'X', price: 1, cost: 1 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.update(employee, 'p1', { cost: 5 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(products.save).not.toHaveBeenCalled();
  });

  it('crea con los valores por defecto', async () => {
    const { products, service } = setup();
    await service.create(owner, { name: 'Agua', price: 1000 });
    expect(products.save).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: BUSINESS,
        cost: 0,
        isActive: true,
        categoryId: null,
      }),
    );
  });

  it('rechaza una categoría que no es de este negocio', async () => {
    const { products, service } = setup();
    await expect(
      service.create(owner, { name: 'X', price: 1, categoryId: 'ajena' }),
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
