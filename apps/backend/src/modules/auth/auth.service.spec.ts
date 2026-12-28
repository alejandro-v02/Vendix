import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { AuthService } from './auth.service';
import { hashPassword } from './password';
import { EmailVerificationService } from './email-verification.service';
import { SessionsService } from './sessions.service';

const sessionsFake = () => ({
  issue: jest.fn().mockResolvedValue('token-de-renovacion'),
  rotate: jest.fn(),
  revokeAll: jest.fn().mockResolvedValue(undefined),
  revokeSessionOf: jest.fn().mockResolvedValue(undefined),
});

const verificationFake = () => ({ sendInBackground: jest.fn() });

const dto = {
  email: 'ana@ejemplo.com',
  password: 'Clave-segura-1',
  fullName: 'Ana Gómez',
};

describe('AuthService.register', () => {
  const users = {
    existsBy: jest.fn(),
    create: jest.fn((data: Partial<User>) => data),
    save: jest.fn((data: Partial<User>) =>
      Promise.resolve({ ...data, id: 'u-1' }),
    ),
  };
  const verification = verificationFake();
  const service = new AuthService(
    users as unknown as Repository<User>,
    {} as JwtService,
    sessionsFake() as unknown as SessionsService,
    verification as unknown as EmailVerificationService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    users.existsBy.mockResolvedValue(false);
  });

  it('guarda la contraseña cifrada y no la devuelve', async () => {
    const result = await service.register(dto);

    expect(result).toEqual({
      id: 'u-1',
      email: dto.email,
      fullName: dto.fullName,
      emailVerified: false,
    });
    const saved = users.save.mock.calls[0][0];
    expect(saved.passwordHash).toMatch(/^scrypt\$/);
    expect(saved.passwordHash).not.toContain(dto.password);
  });

  it('manda el enlace de verificación sin esperar a que salga', async () => {
    await service.register(dto);
    expect(verification.sendInBackground).toHaveBeenCalledWith('u-1');
  });

  it('rechaza un correo ya registrado', async () => {
    users.existsBy.mockResolvedValue(true);

    await expect(service.register(dto)).rejects.toThrow(ConflictException);
    expect(users.save).not.toHaveBeenCalled();
  });

  it('responde conflicto si el índice único salta al guardar', async () => {
    users.save.mockRejectedValueOnce(
      new QueryFailedError(
        'INSERT',
        [],
        Object.assign(new Error('duplicado'), { code: '23505' }),
      ),
    );

    await expect(service.register(dto)).rejects.toThrow(ConflictException);
  });
});

describe('AuthService.login', () => {
  const users = { findOne: jest.fn(), findOneBy: jest.fn() };
  const jwt = new JwtService({
    secret: 'una-clave-de-prueba-de-32-caracteres',
  });
  const sessions = sessionsFake();
  const service = new AuthService(
    users as unknown as Repository<User>,
    jwt,
    sessions as unknown as SessionsService,
    verificationFake() as unknown as EmailVerificationService,
  );
  let stored: Partial<User>;

  beforeAll(async () => {
    stored = {
      id: 'u-1',
      email: dto.email,
      fullName: dto.fullName,
      passwordHash: await hashPassword(dto.password),
    };
  });

  it('entrega un token con el id del usuario y sin el hash', async () => {
    users.findOne.mockResolvedValue(stored);

    const session = await service.login(dto);

    expect(jwt.verify(session.accessToken)).toMatchObject({ sub: 'u-1' });
    expect(session.user).not.toHaveProperty('passwordHash');
    expect(session.refreshToken).toBe('token-de-renovacion');
    expect(sessions.issue).toHaveBeenCalledWith('u-1', {});
  });

  it('la renovación entrega tokens nuevos y el usuario', async () => {
    sessions.rotate.mockResolvedValue({ userId: 'u-1', refreshToken: 'nuevo' });
    users.findOneBy.mockResolvedValue(stored);

    const session = await service.refresh({ refreshToken: 'viejo' });

    expect(session.refreshToken).toBe('nuevo');
    expect(jwt.verify(session.accessToken)).toMatchObject({ sub: 'u-1' });
  });

  it('si la cuenta ya no existe, la renovación cierra todas sus sesiones', async () => {
    sessions.rotate.mockResolvedValue({ userId: 'u-1', refreshToken: 'nuevo' });
    users.findOneBy.mockResolvedValue(null);

    await expect(service.refresh({ refreshToken: 'viejo' })).rejects.toThrow(
      UnauthorizedException,
    );
    expect(sessions.revokeAll).toHaveBeenCalledWith('u-1');
  });

  it('da el mismo error con contraseña mala o correo inexistente', async () => {
    const message = 'Correo o contraseña incorrectos';

    users.findOne.mockResolvedValue(stored);
    await expect(
      service.login({ email: dto.email, password: 'otra-clave' }),
    ).rejects.toThrow(new UnauthorizedException(message));

    users.findOne.mockResolvedValue(null);
    await expect(service.login(dto)).rejects.toThrow(
      new UnauthorizedException(message),
    );
  });
});
