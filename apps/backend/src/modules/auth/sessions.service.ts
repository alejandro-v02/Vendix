import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { IsNull, LessThan, Repository } from 'typeorm';
import { generateRefreshToken, hashToken } from './refresh-token';
import { RefreshToken } from './refresh-token.entity';

const INVALID = 'Sesión no válida o vencida';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Un token ya usado que llega otra vez dentro de este margen es casi seguro un doble clic o dos
 * pestañas renovando a la vez: se rechaza, pero no se castiga a toda la sesión.
 */
export const REUSE_GRACE_MS = 10_000;

export interface RequestContext {
  userAgent?: string;
}

/**
 * Tokens de renovación: cada uso entrega uno nuevo y revoca el anterior. Si alguien presenta
 * un token que ya se usó (pasado el margen), se asume que fue robado y se revoca toda la
 * familia, así que tanto el ladrón como la víctima deben volver a iniciar sesión.
 */
@Injectable()
export class SessionsService {
  private readonly lifetimeMs: number;

  constructor(
    @InjectRepository(RefreshToken)
    private readonly tokens: Repository<RefreshToken>,
    config: ConfigService,
  ) {
    // El valor viene del entorno como texto.
    this.lifetimeMs = Number(config.get('REFRESH_TOKEN_DAYS', 30)) * DAY_MS;
  }

  /** Emite un token nuevo. Sin `familyId` empieza una sesión nueva. */
  async issue(
    userId: string,
    context: RequestContext = {},
    familyId: string = randomUUID(),
  ): Promise<string> {
    const token = generateRefreshToken();
    await this.tokens.insert({
      userId,
      familyId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + this.lifetimeMs),
      revokedAt: null,
      userAgent: context.userAgent?.slice(0, 255) ?? null,
    });
    // Limpieza de paso: los vencidos de esta persona de hace más de un día.
    await this.tokens.delete({
      userId,
      expiresAt: LessThan(new Date(Date.now() - DAY_MS)),
    });
    return token;
  }

  /** Cambia un token válido por uno nuevo de la misma familia. */
  async rotate(
    token: string,
    context: RequestContext = {},
  ): Promise<{ userId: string; refreshToken: string }> {
    const row = await this.tokens.findOneBy({ tokenHash: hashToken(token) });
    if (!row) throw new UnauthorizedException(INVALID);

    if (row.revokedAt) {
      const age = Date.now() - row.revokedAt.getTime();
      if (age > REUSE_GRACE_MS) await this.revokeFamily(row.familyId);
      throw new UnauthorizedException(INVALID);
    }
    if (row.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException(INVALID);
    }

    // Solo una petición puede gastar el token: la condición `revoked_at IS NULL` decide.
    const spent = await this.tokens.update(
      { id: row.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    if (!spent.affected) throw new UnauthorizedException(INVALID);

    return {
      userId: row.userId,
      refreshToken: await this.issue(row.userId, context, row.familyId),
    };
  }

  /** Cierra la sesión a la que pertenece el token. No dice si el token existía. */
  async revokeSessionOf(token: string): Promise<void> {
    const row = await this.tokens.findOneBy({ tokenHash: hashToken(token) });
    if (row) await this.revokeFamily(row.familyId);
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.tokens.update(
      { familyId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  /** Cierra todas las sesiones de una persona, en todos sus dispositivos. */
  async revokeAll(userId: string): Promise<void> {
    await this.tokens.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }
}
