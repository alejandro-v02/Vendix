import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/database-errors';
import { User } from '../users/user.entity';
import { BusinessContext } from './business-context';
import { BusinessMembership, BusinessRole } from './business-membership.entity';
import { InvitationsService, InvitationView } from './invitations.service';
import { canAssignRole } from './permissions';

/** Una persona del equipo tal como la ve quien gestiona el negocio. */
export interface Member {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: BusinessRole;
  joinedAt: Date;
  isYou: boolean;
}

const ORDER: Record<BusinessRole, number> = {
  [BusinessRole.OWNER]: 0,
  [BusinessRole.ADMIN]: 1,
  [BusinessRole.MANAGER]: 2,
  [BusinessRole.EMPLOYEE]: 3,
};

const NOT_FOUND = 'Esa persona no está en tu equipo';

/** Gestión del equipo del negocio activo. Las reglas de quién puede qué viven en `canAssignRole`. */
@Injectable()
export class TeamService {
  constructor(
    @InjectRepository(BusinessMembership)
    private readonly memberships: Repository<BusinessMembership>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly invitations: InvitationsService,
  ) {}

  async list(context: BusinessContext, userId: string): Promise<Member[]> {
    const rows = await this.memberships.find({
      where: { businessId: context.businessId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
    return rows
      .filter((m) => m.user)
      .map((m) => toMember(m, userId))
      .sort((a, b) => ORDER[a.role] - ORDER[b.role]);
  }

  /**
   * Agrega a alguien que ya tiene cuenta. Si el correo no tiene cuenta se crea una invitación y
   * se le envía por correo: se unirá cuando la acepte.
   */
  async add(
    context: BusinessContext,
    actorId: string,
    email: string,
    role: BusinessRole,
  ): Promise<Member | InvitationView> {
    // Se compara como alta: la persona aún no tiene rol, así que no hay a quién "tocar".
    if (!canAssignRole(context.role, BusinessRole.EMPLOYEE, role)) {
      throw new ForbiddenException('No puedes dar ese rol');
    }
    const user = await this.users.findOneBy({ email });
    // Sin cuenta: se le envía una invitación y se unirá cuando la acepte.
    if (!user) return this.invitations.invite(context, actorId, email, role);
    try {
      const saved = await this.memberships.save(
        this.memberships.create({
          userId: user.id,
          businessId: context.businessId,
          role,
        }),
      );
      return toMember({ ...saved, user }, actorId);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Esa persona ya está en tu equipo');
      }
      throw error;
    }
  }

  async changeRole(
    context: BusinessContext,
    actorId: string,
    membershipId: string,
    role: BusinessRole,
  ): Promise<Member> {
    const target = await this.find(context, membershipId);
    if (target.userId === actorId) {
      throw new ForbiddenException('No puedes cambiar tu propio rol');
    }
    if (!canAssignRole(context.role, target.role, role)) {
      throw new ForbiddenException(
        'No puedes cambiar el rol de esta persona o dar ese rol',
      );
    }
    target.role = role;
    await this.memberships.save(target);
    return toMember(target, actorId);
  }

  async remove(
    context: BusinessContext,
    actorId: string,
    membershipId: string,
  ): Promise<void> {
    const target = await this.find(context, membershipId);
    if (target.userId === actorId) {
      throw new ForbiddenException('No puedes quitarte a ti mismo del equipo');
    }
    // Quitar exige tener autoridad sobre quien tiene hoy ese rol (el OWNER nunca se quita).
    if (!canAssignRole(context.role, target.role, target.role)) {
      throw new ForbiddenException('No puedes quitar a esta persona');
    }
    // Borrado real: la fila no guarda nada más y así la persona puede volver a agregarse.
    await this.memberships.delete({ id: target.id });
  }

  private async find(
    { businessId }: BusinessContext,
    id: string,
  ): Promise<BusinessMembership & { user: User }> {
    const found = await this.memberships.findOne({
      where: { id, businessId },
      relations: { user: true },
    });
    if (!found?.user) throw new NotFoundException(NOT_FOUND);
    return found as BusinessMembership & { user: User };
  }
}

function toMember(
  m: BusinessMembership & { user?: User },
  actorId: string,
): Member {
  return {
    id: m.id,
    userId: m.userId,
    email: m.user!.email,
    fullName: m.user!.fullName,
    role: m.role,
    joinedAt: m.createdAt,
    isYou: m.userId === actorId,
  };
}
