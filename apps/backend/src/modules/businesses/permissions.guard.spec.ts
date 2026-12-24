import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BusinessRequest } from './business-context';
import { BusinessRole } from './business-membership.entity';
import { Permission } from './permissions';
import { PermissionsGuard } from './permissions.guard';

function run(
  required: Permission | undefined,
  business: BusinessRequest['business'],
): boolean {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(required),
  } as unknown as Reflector;
  const guard = new PermissionsGuard(reflector);
  return guard.canActivate({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ business }) }),
  } as unknown as ExecutionContext);
}

const as = (role: BusinessRole) => ({ businessId: 'b', role });

describe('PermissionsGuard', () => {
  it('deja pasar a un rol que tiene el permiso', () => {
    expect(run(Permission.SalesVoid, as(BusinessRole.MANAGER))).toBe(true);
    expect(run(Permission.BusinessDelete, as(BusinessRole.OWNER))).toBe(true);
  });

  it('niega a un rol que no lo tiene', () => {
    expect(() => run(Permission.SalesVoid, as(BusinessRole.EMPLOYEE))).toThrow(
      ForbiddenException,
    );
    expect(() =>
      run(Permission.BusinessSettings, as(BusinessRole.MANAGER)),
    ).toThrow(ForbiddenException);
  });

  it('ante la duda niega: sin negocio activo o sin permiso declarado', () => {
    expect(() => run(Permission.SalesCharge, undefined)).toThrow(
      ForbiddenException,
    );
    expect(() => run(undefined, as(BusinessRole.OWNER))).toThrow(
      ForbiddenException,
    );
  });
});
