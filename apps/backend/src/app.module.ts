import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AppThrottlerGuard,
  isAuthRoute,
  LIMITS,
} from './common/rate-limit/app-throttler.guard';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { buildDataSourceOptions } from './config/database.config';
import { validateEnv } from './config/env.validation';
import { buildRateLimits } from './config/rate-limit.config';
import { AuthModule } from './modules/auth/auth.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { HealthController } from './modules/health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...buildDataSourceOptions(process.env),
        autoLoadEntities: false,
      }),
    }),
    // Los límites se leen al crear la app (no al importar) para poder ajustarlos en las pruebas.
    ThrottlerModule.forRootAsync({
      useFactory: () => {
        const limits = buildRateLimits(process.env);
        return {
          errorMessage:
            'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.',
          throttlers: [
            { name: LIMITS.general, ...limits.general },
            {
              name: LIMITS.login,
              ...limits.login,
              skipIf: (context) => !isAuthRoute(context, 'login'),
            },
            {
              name: LIMITS.loginIp,
              ...limits.loginIp,
              skipIf: (context) => !isAuthRoute(context, 'login'),
            },
            {
              name: LIMITS.register,
              ...limits.register,
              skipIf: (context) => !isAuthRoute(context, 'register'),
            },
            {
              name: LIMITS.forgot,
              ...limits.forgot,
              skipIf: (context) => !isAuthRoute(context, 'forgot-password'),
            },
          ],
        };
      },
    }),
    AuthModule,
    BusinessesModule,
    InventoryModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
  ],
})
export class AppModule {}
