import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { frontendBaseUrl } from '../mail/mail.config';
import { MailService } from '../mail/mail.service';
import {
  passwordChangedEmail,
  passwordResetEmail,
} from '../mail/mail.templates';
import { User } from '../users/user.entity';
import { hashPassword } from './password';
import { PasswordResetToken } from './password-reset-token.entity';
import { generateRefreshToken, hashToken } from './refresh-token';
import { SessionsService } from './sessions.service';

/** Cuánto vale el enlace del correo. */
export const RESET_TTL_MINUTES = 60;
/** Si ya se pidió uno hace menos de esto, no se manda otro (evita llenar el buzón ajeno). */
export const RESET_COOLDOWN_MS = 60_000;

const INVALID_LINK =
  'El enlace no es válido o ya venció. Pide uno nuevo desde «¿Olvidaste tu contraseña?».';

/** Recuperación de contraseña: un enlace de un solo uso, de vida corta, enviado por correo. */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @InjectRepository(PasswordResetToken)
    private readonly tokens: Repository<PasswordResetToken>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly sessions: SessionsService,
    private readonly mail: MailService,
  ) {}

  /**
   * Responde siempre igual, exista o no la cuenta, y sin esperar al trabajo real: así ni el
   * mensaje ni el tiempo revelan qué correos tienen cuenta.
   */
  requestReset(email: string): void {
    this.process(email).catch((error: unknown) =>
      this.logger.error(
        `No se pudo preparar el restablecimiento: ${error instanceof Error ? error.message : 'error desconocido'}`,
      ),
    );
  }

  /** El trabajo de `requestReset`; público para poder probarlo esperando su resultado. */
  async process(email: string): Promise<void> {
    const user = await this.users.findOneBy({ email });
    if (!user) return;

    const recent = await this.tokens.findOne({
      where: {
        userId: user.id,
        createdAt: MoreThan(new Date(Date.now() - RESET_COOLDOWN_MS)),
      },
    });
    if (recent) return;

    // Solo vale el enlace más reciente: los anteriores sin usar se anulan.
    await this.tokens.update(
      { userId: user.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    const token = generateRefreshToken();
    await this.tokens.insert({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000),
      usedAt: null,
    });
    const url = `${frontendBaseUrl(process.env)}/restablecer?token=${encodeURIComponent(token)}`;
    await this.mail.send(
      user.email,
      passwordResetEmail(user.fullName, url, RESET_TTL_MINUTES),
    );
  }

  /** Cambia la contraseña, gasta el enlace y cierra todas las sesiones abiertas. */
  async reset(token: string, password: string): Promise<void> {
    const passwordHash = await hashPassword(password);
    const now = new Date();

    const user = await this.dataSource.transaction(async (manager) => {
      const found = await manager.findOne(PasswordResetToken, {
        where: { tokenHash: hashToken(token), usedAt: IsNull() },
      });
      if (!found || found.expiresAt <= now) {
        throw new BadRequestException(INVALID_LINK);
      }
      // El UPDATE condicional decide quién gana si el enlace se usa dos veces a la vez.
      const claimed = await manager.update(
        PasswordResetToken,
        { id: found.id, usedAt: IsNull() },
        { usedAt: now },
      );
      if (!claimed.affected) throw new BadRequestException(INVALID_LINK);

      await manager.update(User, { id: found.userId }, { passwordHash });
      await manager.update(
        PasswordResetToken,
        { userId: found.userId, usedAt: IsNull() },
        { usedAt: now },
      );
      return manager.findOneBy(User, { id: found.userId });
    });

    // Quien tuviera la sesión abierta (incluido un posible intruso) debe volver a entrar.
    await this.sessions.revokeAll(user!.id);
    await this.mail.send(user!.email, passwordChangedEmail(user!.fullName));
  }
}
