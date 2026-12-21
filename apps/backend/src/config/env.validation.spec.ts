import { validateEnv } from './env.validation';

const valid = { DB_USER: 'vendix', DB_PASSWORD: 'secreta', DB_NAME: 'vendix' };

describe('validateEnv', () => {
  it('acepta la configuración mínima', () => {
    expect(validateEnv(valid)).toEqual(valid);
  });

  it('rechaza una variable obligatoria ausente', () => {
    expect(() => validateEnv({ DB_USER: 'vendix', DB_NAME: 'vendix' })).toThrow(
      'DB_PASSWORD',
    );
  });

  it('rechaza un puerto que no es un número', () => {
    expect(() => validateEnv({ ...valid, DB_PORT: 'abc' })).toThrow('DB_PORT');
  });
});
