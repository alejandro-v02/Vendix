import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/auth.guard';
import { BusinessRole } from './business-membership.entity';

/** Encabezado con el que el cliente dice en qué negocio está trabajando. */
export const BUSINESS_HEADER = 'x-business-id';

/** El negocio activo de la petición, ya validado contra las membresías de la persona. */
export interface BusinessContext {
  businessId: string;
  role: BusinessRole;
}

export type BusinessRequest = AuthenticatedRequest & {
  business?: BusinessContext;
};

/** Negocio activo y rol de la persona en él; solo en rutas con `BusinessContextGuard`. */
export const CurrentBusiness = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<BusinessRequest>().business,
);
