import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { frontendBaseUrl } from '../mail/mail.config';
import { MailService } from '../mail/mail.service';
import { verificationEmail } from '../mail/mail.templates';
import { User } from '../users/user.entity';
import { EmailVerificationToken } from './email-verification-token.entity';
import { generateRefreshToken, hashToken } from './refresh-token';

/** Cuánto vale el enlace de confirmación. */
export const VERIFY_TTL_HOURS = 48;
/** Entre un envío y el siguiente debe pasar este tiempo. */
export const VERIFY_COOLDOWN_MS = 60_000;

const INVALID_LINK =
  'El enlace no es válido o ya venció. Pide uno nuevo desde tu cuenta.';

/** Confirmación del correo: un enlace de un solo uso que se manda al registrarse. */
@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);

  constructor(
    @InjectRepository(EmailVerificationToken)
    private readonly tokens: Repository<EmailVerificationToken>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly mail: MailService,
  ) {}

  /** Envía el enlace sin hacer esperar a quien se registra; un fallo solo queda en el log. */
  sendInBackground(userId: string): void {
    this.send(userId).catch((error: unknown) =>
      this.logger.error(
        `No se pudo preparar la verificación: ${error instanceof Error ? error.message : 'error desconocido'}`,
      ),
    );
  }

  /**
   * Crea un enlace nuevo (anulando los anteriores) y lo manda al correo de la cuenta.
   * Devuelve `false` si no hacía falta: ya está verificada, no existe o se envió hace poco.
   */
  async send(userId: string): Promise<boolean> {
    const user = await this.users.findOneBy({ id: userId });
    if (!user || user.emailVerified) return false;

    const recent = await this.tokens.findOne({
      where: {
        userId,
        createdAt: MoreThan(new Date(Date.now() - VERIFY_COOLDOWN_MS)),
      },
    });
    if (recent) return false;

    await this.tokens.update(
      { userId, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    const token = generateRefreshToken();
    await this.tokens.insert({
      userId,
      tokenHash: hashToken(token),
      email: user.email,
      expiresAt: new Date(Date.now() + VERIFY_TTL_HOURS * 3_600_000),
      usedAt: null,
    });
    const url = `${frontendBaseUrl(process.env)}/verificar?token=${encodeURIComponent(token)}`;
    await this.mail.send(
      user.email,
      verificationEmail(user.fullName, url, VERIFY_TTL_HOURS),
    );
    return true;
  }

  /** Marca el correo como verificado con el token del enlace. */
  async verify(token: string): Promise<void> {
    const now = new Date();
    await this.dataSource.transaction(async (manager) => {
      const found = await manager.findOne(EmailVerificationToken, {
        where: { tokenHash: hashToken(token), usedAt: IsNull() },
        relations: { user: true },
      });
      // El correo debe seguir siendo el mismo al que se mandó el enlace.
      if (
        !found ||
        found.expiresAt <= now ||
        found.user?.email !== found.email
      ) {
        throw new BadRequestException(INVALID_LINK);
      }
      const claimed = await manager.update(
        EmailVerificationToken,
        { id: found.id, usedAt: IsNull() },
        { usedAt: now },
      );
      if (!claimed.affected) throw new BadRequestException(INVALID_LINK);
      await manager.update(User, { id: found.userId }, { emailVerified: true });
    });
  }
}
