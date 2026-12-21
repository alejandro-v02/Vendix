import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { hashPassword, verifyPassword } from './password';

/** Datos del usuario que pueden salir de la API. */
export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
}

export interface Session {
  accessToken: string;
  user: PublicUser;
}

const BAD_CREDENTIALS = 'Correo o contraseña incorrectos';
const EMAIL_TAKEN = 'Ya existe una cuenta con ese correo';

export function toPublicUser({ id, email, fullName }: User): PublicUser {
  return { id, email, fullName };
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  /** Hash de relleno: un correo inexistente tarda lo mismo que uno real. */
  private readonly decoyHash = hashPassword('sin-usuario');

  async login({ email, password }: LoginDto): Promise<Session> {
    const user = await this.users.findOne({
      where: { email },
      select: { id: true, email: true, fullName: true, passwordHash: true },
    });
    const valid = await verifyPassword(
      password,
      user?.passwordHash ?? (await this.decoyHash),
    );
    if (!user || !valid) throw new UnauthorizedException(BAD_CREDENTIALS);

    return {
      accessToken: await this.jwt.signAsync({ sub: user.id }),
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
      return toPublicUser(await this.users.save(user));
    } catch (error) {
      // Dos registros simultáneos: el índice único tiene la última palabra.
      if (isUniqueViolation(error)) throw new ConflictException(EMAIL_TAKEN);
      throw error;
    }
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === '23505'
  );
}
