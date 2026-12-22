import { BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { BusinessMembership, BusinessRole } from './business-membership.entity';
import { Business } from './business.entity';
import { BusinessesService } from './businesses.service';

/** Un error de índice único como el que lanza Postgres. */
function uniqueError(): QueryFailedError {
  return new QueryFailedError('INSERT', [], {
    code: '23505',
  } as unknown as Error);
}

function setup(taken: string[] = []) {
  const saved: object[] = [];
  const manager = {
    existsBy: jest.fn().mockResolvedValue(true),
    create: jest.fn((_: unknown, data: object) => ({ id: 'b1', ...data })),
    save: jest.fn((entity: object) => {
      saved.push(entity);
      return Promise.resolve(entity);
    }),
  };
  const dataSource = {
    transaction: jest.fn((run: (m: typeof manager) => Promise<unknown>) =>
      run(manager),
    ),
  } as unknown as DataSource;
  const businesses = {
    existsBy: jest.fn(({ slug }: { slug: string }) =>
      Promise.resolve(taken.includes(slug)),
    ),
  } as unknown as Repository<Business>;
  const service = new BusinessesService(
    dataSource,
    {} as Repository<BusinessMembership>,
    businesses,
  );
  return { service, manager, saved, dataSource };
}

describe('BusinessesService.create', () => {
  it('guarda el negocio y deja al creador como OWNER', async () => {
    const { service, saved } = setup();
    const result = await service.create('u1', { name: 'Tienda La Esquina' });

    expect(result).toMatchObject({
      slug: 'tienda-la-esquina',
      role: BusinessRole.OWNER,
    });
    expect(saved).toHaveLength(2);
    expect(saved[1]).toMatchObject({
      userId: 'u1',
      businessId: 'b1',
      role: BusinessRole.OWNER,
    });
  });

  it('agrega un número cuando la dirección generada ya existe', async () => {
    const { service } = setup(['tienda', 'tienda-2']);
    const result = await service.create('u1', { name: 'Tienda' });
    expect(result.slug).toBe('tienda-3');
  });

  it('con una dirección propia ocupada responde 409 sin inventar otra', async () => {
    const { service, dataSource } = setup();
    (dataSource.transaction as jest.Mock).mockRejectedValueOnce(uniqueError());
    await expect(
      service.create('u1', { name: 'Tienda', slug: 'tienda' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('si otro negocio gana la carrera, prueba con la siguiente dirección', async () => {
    const { service, dataSource } = setup();
    (dataSource.transaction as jest.Mock).mockRejectedValueOnce(uniqueError());
    const result = await service.create('u1', { name: 'Tienda' });
    expect(result.slug).toBe('tienda-2');
  });

  it('rechaza una zona horaria inventada', async () => {
    const { service } = setup();
    await expect(
      service.create('u1', { name: 'Tienda', timezone: 'Mi/Pueblo' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza un nombre sin letras ni números', async () => {
    const { service } = setup();
    await expect(service.create('u1', { name: '¡¡¡' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
