import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { TenantEntity } from './tenant.entity';
import { TenantRepository } from './tenant-repository';

class Product extends TenantEntity {}

const BUSINESS = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

function setup() {
  const repo = {
    find: jest.fn().mockResolvedValue([]),
    findAndCount: jest.fn().mockResolvedValue([[], 0]),
    findOne: jest.fn().mockResolvedValue(null),
    count: jest.fn().mockResolvedValue(0),
    create: jest.fn((data: object) => data),
    save: jest.fn((entity: object) => Promise.resolve(entity)),
    softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const scoped = new TenantRepository<Product>(
    repo as unknown as Repository<Product>,
    BUSINESS,
  );
  return { repo, scoped };
}

describe('TenantRepository', () => {
  it('exige un negocio', () => {
    expect(
      () => new TenantRepository<Product>({} as Repository<Product>, ''),
    ).toThrow();
  });

  it('toda lectura va filtrada por el negocio', async () => {
    const { repo, scoped } = setup();
    await scoped.find({ order: { createdAt: 'DESC' } });
    await scoped.findById('abc');
    await scoped.count();
    expect(repo.find).toHaveBeenCalledWith({
      order: { createdAt: 'DESC' },
      where: { businessId: BUSINESS },
    });
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 'abc', businessId: BUSINESS },
    });
    expect(repo.count).toHaveBeenCalledWith({
      where: { businessId: BUSINESS },
    });
  });

  it('puede bloquear una fila sin quitar el filtro de negocio', async () => {
    const { repo, scoped } = setup();
    await scoped.findById('abc', { mode: 'pessimistic_write' });
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { id: 'abc', businessId: BUSINESS },
      lock: { mode: 'pessimistic_write' },
    });
  });

  it('un filtro del llamador no puede cambiar el negocio', async () => {
    const { repo, scoped } = setup();
    await scoped.find({ where: { businessId: OTHER } });
    expect(repo.find).toHaveBeenCalledWith({ where: { businessId: BUSINESS } });
  });

  it('pagina y cuenta sin permitir reemplazar el negocio', async () => {
    const { repo, scoped } = setup();
    await scoped.findAndCount({
      where: { businessId: OTHER },
      take: 10,
    });
    expect(repo.findAndCount).toHaveBeenCalledWith({
      where: { businessId: BUSINESS },
      take: 10,
    });
  });

  it('lo que crea queda con el negocio, aunque venga otro', () => {
    const { scoped } = setup();
    expect(scoped.create({ businessId: OTHER })).toMatchObject({
      businessId: BUSINESS,
    });
  });

  it('guarda un registro nuevo con el negocio propio', async () => {
    const { repo, scoped } = setup();
    const product = Object.assign(new Product(), { businessId: OTHER });
    await scoped.save(product);
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ businessId: BUSINESS }),
    );
  });

  it('no actualiza el registro de otro negocio', async () => {
    const { repo, scoped } = setup();
    const foreign = Object.assign(new Product(), { id: 'ajeno' });
    await expect(scoped.save(foreign)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('actualiza un registro propio', async () => {
    const { repo, scoped } = setup();
    repo.findOne.mockResolvedValue({ id: 'mio' });
    const own = Object.assign(new Product(), { id: 'mio' });
    await scoped.save(own);
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('borra solo lo propio y avisa si no había nada', async () => {
    const { repo, scoped } = setup();
    expect(await scoped.remove('mio')).toBe(true);
    expect(repo.softDelete).toHaveBeenCalledWith({
      id: 'mio',
      businessId: BUSINESS,
    });
    repo.softDelete.mockResolvedValue({ affected: 0 });
    expect(await scoped.remove('ajeno')).toBe(false);
  });
});
