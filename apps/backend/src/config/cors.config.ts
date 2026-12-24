import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

const DEFAULT_ORIGIN = 'http://localhost:4200';

/** Orígenes permitidos: FRONTEND_URL admite varios valores separados por comas. */
export function buildCorsOptions(env: NodeJS.ProcessEnv): CorsOptions {
  const origins = (env.FRONTEND_URL ?? DEFAULT_ORIGIN)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Business-Id'],
    maxAge: 600,
  };
}
