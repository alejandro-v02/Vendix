import {
  BadRequestException,
  ExecutionContext,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { BusinessRequest } from './business-context';
import { BusinessContextGuard } from './business-context.guard';
import { BusinessMembership, BusinessRole } from './business-membership.entity';

const ID = '11111111-1111-4111-8111-111111111111';

function setup(membership: BusinessMembership | null) {
  const findOne = jest.fn().mockResolvedValue(membership);
  const guard = new BusinessContextGuard({
    findOne,
  } as unknown as Repository<BusinessMembership>);
  const run = (request: Partial<BusinessRequest>) =>
    guard.canActivate({
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext);
  return { findOne, run };
}

const member = (business: object = { isActive: true }) =>
  ({ role: BusinessRole.MANAGER, business }) as unknown as BusinessMembership;

describe('BusinessContextGuard', () => {
  it('exige haber iniciado sesión', async () => {
    const { run } = setup(member());
    await expect(
      run({ headers: { 'x-business-id': ID } }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('pide el encabezado y que sea un identificador', async () => {
    const { run, findOne } = setup(member());
    await expect(run({ userId: 'u', headers: {} })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      run({ userId: 'u', headers: { 'x-business-id': 'no-es-uuid' } }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findOne).not.toHaveBeenCalled();
  });

  it('deja el negocio y el rol en la petición', async () => {
    const { run, findOne } = setup(member());
    const request: Partial<BusinessRequest> = {
      userId: 'u',
      headers: { 'x-business-id': ` ${ID} ` },
    };
    await expect(run(request)).resolves.toBe(true);
    expect(request.business).toEqual({
      businessId: ID,
      role: BusinessRole.MANAGER,
    });
    expect(findOne).toHaveBeenCalledWith({
      where: { userId: 'u', businessId: ID },
      relations: { business: true },
    });
  });

  it('responde 404 igual si no es miembro, no existe, está inactivo o borrado', async () => {
    const request = { userId: 'u', headers: { 'x-business-id': ID } };
    for (const found of [
      null,
      { role: BusinessRole.MANAGER } as unknown as BusinessMembership,
      member({ isActive: false }),
      member({ isActive: true, deletedAt: new Date() }),
    ]) {
      const { run } = setup(found);
      await expect(run({ ...request })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    }
  });
});
