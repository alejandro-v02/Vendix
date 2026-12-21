import { INestApplication, ValidationPipe } from '@nestjs/common';
import { buildCorsOptions } from './config/cors.config';

/** Ajustes comunes de la app: los usan el arranque y las pruebas e2e. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.enableCors(buildCorsOptions(process.env));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
