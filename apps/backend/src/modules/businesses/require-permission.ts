import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiForbiddenResponse, ApiHeader } from '@nestjs/swagger';
import { BusinessContextGuard } from './business-context.guard';
import { type Permission, REQUIRED_PERMISSION } from './permissions';
import { PermissionsGuard } from './permissions.guard';

/**
 * Protege una ruta del negocio: exige sesión (`AuthGuard` del controlador), un negocio activo
 * al que la persona pertenezca (`X-Business-Id`) y un rol con el permiso indicado.
 * El módulo que lo use debe importar `BusinessesModule`.
 */
export function RequirePermission(permission: Permission) {
  return applyDecorators(
    SetMetadata(REQUIRED_PERMISSION, permission),
    UseGuards(BusinessContextGuard, PermissionsGuard),
    ApiHeader({
      name: 'X-Business-Id',
      description: 'Id del negocio activo',
      required: true,
    }),
    ApiForbiddenResponse({ description: 'Tu rol no tiene este permiso' }),
  );
}
