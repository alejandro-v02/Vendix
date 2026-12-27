export interface Limit {
  /** Peticiones permitidas dentro de la ventana. */
  limit: number;
  /** Duración de la ventana, en milisegundos. */
  ttl: number;
}

export interface RateLimits {
  /** Toda la API, por IP. */
  general: Limit;
  /** Intentos de inicio de sesión de un mismo correo desde una misma IP. */
  login: Limit;
  /** Intentos de inicio de sesión desde una IP, sea cual sea el correo. */
  loginIp: Limit;
  /** Cuentas creadas desde una IP. */
  register: Limit;
  /** Enlaces de restablecimiento pedidos para un mismo correo desde una misma IP. */
  forgot: Limit;
}

const MINUTE = 60_000;

/** Un valor del entorno que sea un entero positivo; si no, el predeterminado. */
function positive(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

/**
 * Límites de peticiones. Las ventanas son fijas; la cantidad se ajusta por entorno
 * (las pruebas la suben, y la producción puede afinarla sin tocar código).
 */
export function buildRateLimits(env: NodeJS.ProcessEnv): RateLimits {
  return {
    general: { limit: positive(env.RATE_LIMIT_GENERAL, 120), ttl: MINUTE },
    login: { limit: positive(env.RATE_LIMIT_LOGIN, 5), ttl: 5 * MINUTE },
    loginIp: { limit: positive(env.RATE_LIMIT_LOGIN_IP, 20), ttl: 5 * MINUTE },
    register: { limit: positive(env.RATE_LIMIT_REGISTER, 5), ttl: 60 * MINUTE },
    forgot: { limit: positive(env.RATE_LIMIT_FORGOT, 3), ttl: 60 * MINUTE },
  };
}
