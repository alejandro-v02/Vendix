import { generateRefreshToken, hashToken } from './refresh-token';

describe('tokens de renovación', () => {
  it('son largos, distintos y seguros para URL', () => {
    const a = generateRefreshToken();
    const b = generateRefreshToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('la huella es estable, de 64 caracteres y no revela el token', () => {
    const token = generateRefreshToken();
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(token)).not.toContain(token);
    expect(hashToken(token)).not.toBe(hashToken(generateRefreshToken()));
  });
});
