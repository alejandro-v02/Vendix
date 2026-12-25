import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Application } from 'express';
import { buildCorsOptions } from './config/cors.config';

/** Ajustes comunes de la app: los usan el arranque y las pruebas e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  // Detrás de un proxy (Railway, Cloudflare…) la IP que llega es la del proxy: sin esto, el
  // límite de intentos juntaría a todos los usuarios en uno solo.
  const proxies = Number(process.env.TRUST_PROXY ?? 0);
  if (proxies > 0) {
    (app.getHttpAdapter().getInstance() as Application).set(
      'trust proxy',
      proxies,
    );
  }
  app.enableCors(buildCorsOptions(process.env));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
