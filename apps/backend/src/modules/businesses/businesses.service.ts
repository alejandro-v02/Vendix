import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/database-errors';
import { User } from '../users/user.entity';
import { BusinessContext } from './business-context';
import { BusinessMembership, BusinessRole } from './business-membership.entity';
import { Business } from './business.entity';
import { CreateBusinessDto } from './dto/create-business.dto';
import { DeleteBusinessDto } from './dto/delete-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { Permission, ROLE_PERMISSIONS } from './permissions';
import { slugify, withSuffix } from './slug';

/** Un negocio tal como lo ve quien pertenece a él, con su rol. */
export interface BusinessSummary {
  id: string;
  name: string;
  slug: string;
  currency: string;
  timezone: string;
  role: BusinessRole;
}

/** El negocio activo con lo que el rol de quien pregunta puede hacer en él. */
export interface CurrentBusinessSummary extends BusinessSummary {
  permissions: Permission[];
}

const SLUG_TAKEN = 'Esa dirección de tienda ya está en uso';
const MAX_SLUG_ATTEMPTS = 20;

function toSummary(business: Business, role: BusinessRole): BusinessSummary {
  const { id, name, slug, currency, timezone } = business;
  return { id, name, slug, currency, timezone, role };
}

@Injectable()
export class BusinessesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(BusinessMembership)
    private readonly memberships: Repository<BusinessMembership>,
    @InjectRepository(Business)
    private readonly businesses: Repository<Business>,
  ) {}

  /**
   * Crea el negocio y deja a quien lo crea como OWNER. Las dos filas se guardan en una
   * sola transacción: no puede existir un negocio sin dueño.
   */
  async create(
    userId: string,
    dto: CreateBusinessDto,
  ): Promise<BusinessSummary> {
    if (dto.timezone && !isValidTimezone(dto.timezone)) {
      throw new BadRequestException('La zona horaria no es válida');
    }

    if (dto.slug) return this.save(userId, dto, dto.slug, SLUG_TAKEN);

    // Sin dirección propia se genera desde el nombre y, si está tomada, se prueba con número.
    const base = slugify(dto.name);
    if (!base) {
      throw new BadRequestException(
        'El nombre debe tener al menos una letra o un número',
      );
    }
    for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt++) {
      const slug = withSuffix(base, attempt);
      if (await this.businesses.existsBy({ slug })) continue;
      try {
        return await this.save(userId, dto, slug, SLUG_TAKEN);
      } catch (error) {
        // Otro negocio tomó la dirección justo ahora: se sigue con la siguiente.
        if (!(error instanceof ConflictException)) throw error;
      }
    }
    throw new ConflictException(SLUG_TAKEN);
  }

  /** El negocio activo de la petición, ya validado por `BusinessContextGuard`. */
  async current({
    businessId,
    role,
  }: BusinessContext): Promise<CurrentBusinessSummary> {
    const business = await this.businesses.findOneBy({ id: businessId });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    return {
      ...toSummary(business, role),
      permissions: [...ROLE_PERMISSIONS[role]],
    };
  }

  /** Cambia nombre, moneda o zona horaria. Solo lo que viene en la petición. */
  async update(
    context: BusinessContext,
    dto: UpdateBusinessDto,
  ): Promise<CurrentBusinessSummary> {
    const changes = {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.currency !== undefined && { currency: dto.currency }),
      ...(dto.timezone !== undefined && { timezone: dto.timezone }),
    };
    if (!Object.keys(changes).length) {
      throw new BadRequestException('Indica al menos un dato para cambiar');
    }
    if (dto.timezone !== undefined && !isValidTimezone(dto.timezone)) {
      throw new BadRequestException('La zona horaria no es válida');
    }
    await this.businesses.update({ id: context.businessId }, changes);
    return this.current(context);
  }

  /**
   * Elimina el negocio (borrado lógico). Pide escribir su nombre exacto para que no sea un
   * descuido. Su dirección queda libre para volver a usarse.
   */
  async remove(
    { businessId }: BusinessContext,
    dto: DeleteBusinessDto,
  ): Promise<void> {
    const business = await this.businesses.findOneBy({ id: businessId });
    if (!business) throw new NotFoundException('Negocio no encontrado');
    if (dto.confirmName !== business.name) {
      throw new BadRequestException(
        'El nombre no coincide: escribe el nombre exacto del negocio para eliminarlo',
      );
    }
    await this.dataSource.transaction(async (manager) => {
      await manager.update(Business, { id: businessId }, { isActive: false });
      await manager.softDelete(Business, { id: businessId });
    });
  }

  /** Los negocios a los que pertenece el usuario, del más reciente al más antiguo. */
  async listForUser(userId: string): Promise<BusinessSummary[]> {
    const rows = await this.memberships.find({
      where: { userId },
      relations: { business: true },
      order: { createdAt: 'DESC' },
    });
    return rows
      .filter((m) => m.business?.isActive)
      .map((m) => toSummary(m.business!, m.role));
  }

  private async save(
    userId: string,
    dto: CreateBusinessDto,
    slug: string,
    conflictMessage: string,
  ): Promise<BusinessSummary> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        // La cuenta pudo borrarse después de emitir el token.
        if (!(await manager.existsBy(User, { id: userId }))) {
          throw new UnauthorizedException('La cuenta ya no existe');
        }
        const business = await manager.save(
          manager.create(Business, {
            name: dto.name,
            slug,
            ...(dto.currency && { currency: dto.currency }),
            ...(dto.timezone && { timezone: dto.timezone }),
          }),
        );
        await manager.save(
          manager.create(BusinessMembership, {
            userId,
            businessId: business.id,
            role: BusinessRole.OWNER,
          }),
        );
        return toSummary(business, BusinessRole.OWNER);
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(conflictMessage);
      throw error;
    }
  }
}

function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('es-CO', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}
