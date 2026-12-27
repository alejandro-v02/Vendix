import { buildRateLimits } from './rate-limit.config';

describe('buildRateLimits', () => {
  it('usa límites prudentes por defecto', () => {
    expect(buildRateLimits({})).toEqual({
      general: { limit: 120, ttl: 60_000 },
      login: { limit: 5, ttl: 300_000 },
      loginIp: { limit: 20, ttl: 300_000 },
      register: { limit: 5, ttl: 3_600_000 },
      forgot: { limit: 3, ttl: 3_600_000 },
    });
  });

  it('toma la cantidad del entorno', () => {
    const limits = buildRateLimits({
      RATE_LIMIT_LOGIN: '3',
      RATE_LIMIT_REGISTER: '10',
    });
    expect(limits.login.limit).toBe(3);
    expect(limits.register.limit).toBe(10);
  });

  it('ignora valores que no son enteros positivos', () => {
    const limits = buildRateLimits({
      RATE_LIMIT_LOGIN: '0',
      RATE_LIMIT_GENERAL: '-4',
      RATE_LIMIT_REGISTER: 'muchos',
      RATE_LIMIT_LOGIN_IP: '2.5',
    });
    expect(limits.login.limit).toBe(5);
    expect(limits.general.limit).toBe(120);
    expect(limits.register.limit).toBe(5);
    expect(limits.loginIp.limit).toBe(20);
  });
});
