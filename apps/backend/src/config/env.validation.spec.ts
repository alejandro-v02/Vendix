import { validateEnv } from './env.validation';

const valid = {
  DB_USER: 'vendix',
  DB_PASSWORD: 'secreta',
  DB_NAME: 'vendix',
  JWT_SECRET: 'una-clave-de-prueba-de-32-caracteres',
};

describe('validateEnv', () => {
  it('acepta la configuración mínima', () => {
    expect(validateEnv(valid)).toEqual(valid);
  });

  it('rechaza una variable obligatoria ausente', () => {
    expect(() => validateEnv({ DB_USER: 'vendix', DB_NAME: 'vendix' })).toThrow(
      'DB_PASSWORD',
    );
  });

  it('rechaza una clave de sesión corta', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'corta' })).toThrow(
      'JWT_SECRET',
    );
  });

  it('valida la duración de la sesión', () => {
    expect(() =>
      validateEnv({ ...valid, REFRESH_TOKEN_DAYS: '30' }),
    ).not.toThrow();
    expect(() => validateEnv({ ...valid, REFRESH_TOKEN_DAYS: '0' })).toThrow(
      'REFRESH_TOKEN_DAYS',
    );
    expect(() =>
      validateEnv({ ...valid, REFRESH_TOKEN_DAYS: 'mucho' }),
    ).toThrow('REFRESH_TOKEN_DAYS');
  });

  it('rechaza un puerto que no es un número', () => {
    expect(() => validateEnv({ ...valid, DB_PORT: 'abc' })).toThrow('DB_PORT');
  });
});
