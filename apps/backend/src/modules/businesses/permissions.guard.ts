import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BusinessRequest } from './business-context';
import { Permission, REQUIRED_PERMISSION, can } from './permissions';

/**
 * Deja pasar solo si el rol de la persona en el negocio activo tiene el permiso que la ruta
 * pide con `@RequirePermission`. Por seguridad, si falta el negocio activo o el permiso no
 * está declarado, la respuesta es 403: ante la duda se niega.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permission = this.reflector.getAllAndOverride<Permission | undefined>(
      REQUIRED_PERMISSION,
      [context.getHandler(), context.getClass()],
    );
    const business = context
      .switchToHttp()
      .getRequest<BusinessRequest>().business;

    if (!permission || !business || !can(business.role, permission)) {
      throw new ForbiddenException('No tienes permiso para hacer esto');
    }
    return true;
  }
}
