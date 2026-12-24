import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { Repository } from 'typeorm';
import { BUSINESS_HEADER, BusinessRequest } from './business-context';
import { BusinessMembership } from './business-membership.entity';

const NOT_FOUND = 'Negocio no encontrado';

/**
 * Fija el negocio activo de la petición. Va después de `AuthGuard` y exige que la persona
 * pertenezca al negocio del encabezado `X-Business-Id`. Si no pertenece, o el negocio no
 * existe o está desactivado, la respuesta es la misma (404): así nadie descubre qué
 * negocios existen probando identificadores.
 */
@Injectable()
export class BusinessContextGuard implements CanActivate {
  constructor(
    @InjectRepository(BusinessMembership)
    private readonly memberships: Repository<BusinessMembership>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<BusinessRequest>();
    // Sin `AuthGuard` antes no hay a quién comprobarle la membresía.
    if (!request.userId) {
      throw new UnauthorizedException('Sesión no válida o vencida');
    }

    const header = request.headers[BUSINESS_HEADER];
    const businessId = (Array.isArray(header) ? header[0] : header)?.trim();
    if (!businessId) {
      throw new BadRequestException(
        'Indica el negocio con el encabezado X-Business-Id',
      );
    }
    if (!isUUID(businessId)) {
      throw new BadRequestException(
        'X-Business-Id no es un identificador válido',
      );
    }

    const membership = await this.memberships.findOne({
      where: { userId: request.userId, businessId },
      relations: { business: true },
    });
    const business = membership?.business;
    if (!membership || !business || !business.isActive || business.deletedAt) {
      throw new NotFoundException(NOT_FOUND);
    }

    request.business = { businessId, role: membership.role };
    return true;
  }
}
