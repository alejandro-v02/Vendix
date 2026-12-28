import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/database-errors';
import { User } from '../users/user.entity';
import { EmailVerificationService } from './email-verification.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { hashPassword, verifyPassword } from './password';
import { RequestContext, SessionsService } from './sessions.service';

/** Datos del usuario que pueden salir de la API. */
export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  /** Si ya confirmó que el correo es suyo. */
  emailVerified: boolean;
}

export interface Session {
  /** Dura poco (15 minutos por defecto); se renueva con `refreshToken`. */
  accessToken: string;
  /** Dura semanas, se gasta al usarlo y se cambia por uno nuevo. */
  refreshToken: string;
  user: PublicUser;
}

const BAD_CREDENTIALS = 'Correo o contraseña incorrectos';
const EMAIL_TAKEN = 'Ya existe una cuenta con ese correo';

export function toPublicUser({
  id,
  email,
  fullName,
  emailVerified,
}: User): PublicUser {
  return { id, email, fullName, emailVerified: emailVerified === true };
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
    private readonly sessions: SessionsService,
    private readonly verification: EmailVerificationService,
  ) {}

  /** Hash de relleno: un correo inexistente tarda lo mismo que uno real. */
  private readonly decoyHash = hashPassword('sin-usuario');

  async login(
    { email, password }: LoginDto,
    context: RequestContext = {},
  ): Promise<Session> {
    const user = await this.users.findOne({
      where: { email },
      select: {
        id: true,
        email: true,
        fullName: true,
        emailVerified: true,
        passwordHash: true,
      },
    });
    const valid = await verifyPassword(
      password,
      user?.passwordHash ?? (await this.decoyHash),
    );
    if (!user || !valid) throw new UnauthorizedException(BAD_CREDENTIALS);

    return this.openSession(user, context);
  }

  /** Cambia un token de renovación válido por un par nuevo de tokens. */
  async refresh(
    { refreshToken }: RefreshDto,
    context: RequestContext = {},
  ): Promise<Session> {
    const rotated = await this.sessions.rotate(refreshToken, context);
    const user = await this.users.findOneBy({ id: rotated.userId });
    if (!user) {
      // La cuenta se borró: no debe quedar ninguna sesión abierta.
      await this.sessions.revokeAll(rotated.userId);
      throw new UnauthorizedException('La cuenta ya no existe');
    }
    return {
      accessToken: await this.jwt.signAsync({ sub: user.id }),
      refreshToken: rotated.refreshToken,
      user: toPublicUser(user),
    };
  }

  logout(refreshToken: string): Promise<void> {
    return this.sessions.revokeSessionOf(refreshToken);
  }

  logoutAll(userId: string): Promise<void> {
    return this.sessions.revokeAll(userId);
  }

  private async openSession(
    user: User,
    context: RequestContext,
  ): Promise<Session> {
    return {
      accessToken: await this.jwt.signAsync({ sub: user.id }),
      refreshToken: await this.sessions.issue(user.id, context),
      user: toPublicUser(user),
    };
  }

  async profile(userId: string): Promise<PublicUser> {
    const user = await this.users.findOneBy({ id: userId });
    // La cuenta pudo borrarse después de emitir el token.
    if (!user) throw new UnauthorizedException('La cuenta ya no existe');
    return toPublicUser(user);
  }

  async register(dto: RegisterDto): Promise<PublicUser> {
    if (await this.users.existsBy({ email: dto.email })) {
      throw new ConflictException(EMAIL_TAKEN);
    }

    const user = this.users.create({
      email: dto.email,
      fullName: dto.fullName,
      passwordHash: await hashPassword(dto.password),
    });

    try {
      const saved = await this.users.save(user);
      this.verification.sendInBackground(saved.id);
      return toPublicUser(saved);
    } catch (error) {
      // Dos registros simultáneos: el índice único tiene la última palabra.
      if (isUniqueViolation(error)) throw new ConflictException(EMAIL_TAKEN);
      throw error;
    }
  }
}
