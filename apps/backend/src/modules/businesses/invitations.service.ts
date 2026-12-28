import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { generateRefreshToken, hashToken } from '../auth/refresh-token';
import { frontendBaseUrl } from '../mail/mail.config';
import { MailService } from '../mail/mail.service';
import { invitationEmail } from '../mail/mail.templates';
import { User } from '../users/user.entity';
import { BusinessContext } from './business-context';
import { BusinessInvitation } from './business-invitation.entity';
import { BusinessMembership, BusinessRole } from './business-membership.entity';
import { Business } from './business.entity';
import { canAssignRole } from './permissions';

export const INVITATION_DAYS = 7;

const INVALID =
  'La invitación no es válida o ya venció. Pide que te inviten de nuevo.';

const ROLE_LABELS: Record<BusinessRole, string> = {
  [BusinessRole.OWNER]: 'Dueño',
  [BusinessRole.ADMIN]: 'Administrador',
  [BusinessRole.MANAGER]: 'Gerente',
  [BusinessRole.EMPLOYEE]: 'Empleado',
};

/** Una invitación pendiente tal como la ve quien gestiona el equipo. */
export interface InvitationView {
  id: string;
  email: string;
  role: BusinessRole;
  expiresAt: Date;
  createdAt: Date;
  /** Siempre `true`: distingue una invitación de un miembro en `POST /members`. */
  invitation: true;
}

export interface InvitationPreview {
  email: string;
  role: BusinessRole;
  businessName: string;
  inviterName: string;
}

function toView(i: BusinessInvitation): InvitationView {
  return {
    id: i.id,
    email: i.email,
    role: i.role,
    expiresAt: i.expiresAt,
    createdAt: i.createdAt,
    invitation: true,
  };
}

/** Invitaciones por correo: se crean para correos sin cuenta y se aceptan con el token del enlace. */
@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(BusinessInvitation)
    private readonly invitations: Repository<BusinessInvitation>,
    @InjectRepository(Business)
    private readonly businesses: Repository<Business>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly mail: MailService,
  ) {}

  async invite(
    context: BusinessContext,
    actorId: string,
    email: string,
    role: BusinessRole,
  ): Promise<InvitationView> {
    if (!canAssignRole(context.role, BusinessRole.EMPLOYEE, role)) {
      throw new ForbiddenException('No puedes dar ese rol');
    }
    const [business, actor] = await Promise.all([
      this.businesses.findOneByOrFail({ id: context.businessId }),
      this.users.findOneByOrFail({ id: actorId }),
    ]);

    // Una sola invitación pendiente por correo: invitar de nuevo reemplaza a la anterior.
    await this.invitations.delete({
      businessId: context.businessId,
      email,
      acceptedAt: IsNull(),
    });
    const token = generateRefreshToken();
    const saved = await this.invitations.save(
      this.invitations.create({
        businessId: context.businessId,
        email,
        role,
        tokenHash: hashToken(token),
        invitedBy: actorId,
        expiresAt: new Date(Date.now() + INVITATION_DAYS * 86_400_000),
        acceptedAt: null,
      }),
    );
    const url = `${frontendBaseUrl(process.env)}/invitacion?token=${encodeURIComponent(token)}`;
    await this.mail.send(
      email,
      invitationEmail(
        actor.fullName,
        business.name,
        ROLE_LABELS[role],
        url,
        INVITATION_DAYS,
      ),
    );
    return toView(saved);
  }

  async list({ businessId }: BusinessContext): Promise<InvitationView[]> {
    const rows = await this.invitations.find({
      where: {
        businessId,
        acceptedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
    });
    return rows.map(toView);
  }

  async cancel(context: BusinessContext, id: string): Promise<void> {
    const found = await this.invitations.findOneBy({
      id,
      businessId: context.businessId,
      acceptedAt: IsNull(),
    });
    if (!found) throw new NotFoundException('Esa invitación no existe');
    if (!canAssignRole(context.role, BusinessRole.EMPLOYEE, found.role)) {
      throw new ForbiddenException('No puedes cancelar esta invitación');
    }
    await this.invitations.delete({ id: found.id });
  }

  /** Lo que se muestra antes de iniciar sesión: a qué negocio y con qué rol te invitaron. */
  async preview(token: string): Promise<InvitationPreview> {
    const found = await this.findPending(token);
    const [business, inviter] = await Promise.all([
      this.businesses.findOneBy({ id: found.businessId }),
      this.users.findOneBy({ id: found.invitedBy }),
    ]);
    if (!business?.isActive) throw new BadRequestException(INVALID);
    return {
      email: found.email,
      role: found.role,
      businessName: business.name,
      inviterName: inviter?.fullName ?? 'Alguien',
    };
  }

  /**
   * Convierte la invitación en membresía. Quien la acepta debe tener una cuenta con el mismo
   * correo al que se envió; abrir el enlace desde ese buzón además confirma el correo.
   */
  async accept(userId: string, token: string): Promise<{ businessId: string }> {
    const found = await this.findPending(token);
    const user = await this.users.findOneBy({ id: userId });
    if (!user) throw new ForbiddenException('La cuenta ya no existe');
    if (user.email.toLowerCase() !== found.email.toLowerCase()) {
      throw new ForbiddenException(
        `Esta invitación es para ${found.email}. Inicia sesión con ese correo.`,
      );
    }
    const now = new Date();
    await this.dataSource.transaction(async (manager) => {
      const claimed = await manager.update(
        BusinessInvitation,
        { id: found.id, acceptedAt: IsNull() },
        { acceptedAt: now },
      );
      if (!claimed.affected) throw new BadRequestException(INVALID);
      const already = await manager.existsBy(BusinessMembership, {
        userId,
        businessId: found.businessId,
      });
      if (!already) {
        await manager.insert(BusinessMembership, {
          userId,
          businessId: found.businessId,
          role: found.role,
        });
      }
      await manager.update(User, { id: userId }, { emailVerified: true });
    });
    return { businessId: found.businessId };
  }

  private async findPending(token: string): Promise<BusinessInvitation> {
    const found = await this.invitations.findOneBy({
      tokenHash: hashToken(token),
      acceptedAt: IsNull(),
    });
    if (!found || found.expiresAt <= new Date()) {
      throw new BadRequestException(INVALID);
    }
    return found;
  }
}
