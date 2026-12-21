import { ConflictException } from '@nestjs/common';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { AuthService } from './auth.service';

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
  const service = new AuthService(users as unknown as Repository<User>);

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
    });
    const saved = users.save.mock.calls[0][0];
    expect(saved.passwordHash).toMatch(/^scrypt\$/);
    expect(saved.passwordHash).not.toContain(dto.password);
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
