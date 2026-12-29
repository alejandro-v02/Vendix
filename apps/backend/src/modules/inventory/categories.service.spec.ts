import { ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { BusinessRole } from '../businesses/business-membership.entity';
import { CategoriesService } from './categories.service';
import { Category } from './category.entity';
import { Product } from './product.entity';

const CONTEXT = {
  businessId: '11111111-1111-4111-8111-111111111111',
  role: BusinessRole.MANAGER,
};

function setup(existing: Partial<Category>[] = []) {
  const categories = {
    find: jest.fn().mockResolvedValue(existing),
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((data: object) => data),
    save: jest.fn((c: Category) => Promise.resolve({ ...c, id: 'nueva' })),
    softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const products = {
    update: jest.fn().mockResolvedValue({ affected: 0 }),
    count: jest.fn().mockResolvedValue(0),
  };
  const service = new CategoriesService(
    categories as unknown as Repository<Category>,
    products as unknown as Repository<Product>,
  );
  return { categories, products, service };
}

describe('CategoriesService', () => {
  it('crea la categoría en el negocio activo', async () => {
    const { categories, service } = setup();
    const created = await service.create(CONTEXT, 'Bebidas');
    expect(created).toEqual({ id: 'nueva', name: 'Bebidas', productCount: 0 });
    expect(categories.save).toHaveBeenCalledWith(
      expect.objectContaining({ businessId: CONTEXT.businessId }),
    );
  });

  it('rechaza un nombre repetido sin importar mayúsculas', async () => {
    const { categories, service } = setup([{ id: 'a', name: 'Bebidas' }]);
    await expect(service.create(CONTEXT, 'bebidas')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(categories.save).not.toHaveBeenCalled();
  });

  it('permite renombrar con el mismo nombre de la propia categoría', async () => {
    const { categories, service } = setup([{ id: 'a', name: 'Bebidas' }]);
    categories.findOne.mockResolvedValue({ id: 'a', name: 'Bebidas' });
    const renamed = await service.rename(CONTEXT, 'a', 'BEBIDAS');
    expect(renamed.name).toBe('BEBIDAS');
  });

  it('no renombra una categoría que no es del negocio', async () => {
    const { service } = setup();
    await expect(service.rename(CONTEXT, 'x', 'Aseo')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('al borrar, sus productos quedan sin categoría', async () => {
    const { categories, products, service } = setup();
    categories.findOne.mockResolvedValue({ id: 'a' });
    await service.remove(CONTEXT, 'a');
    expect(products.update).toHaveBeenCalledWith(
      { businessId: CONTEXT.businessId, categoryId: 'a' },
      { categoryId: null },
    );
    expect(categories.softDelete).toHaveBeenCalled();
  });

  it('borrar lo que no existe responde 404 y no toca productos', async () => {
    const { products, service } = setup();
    await expect(service.remove(CONTEXT, 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(products.update).not.toHaveBeenCalled();
  });
});
