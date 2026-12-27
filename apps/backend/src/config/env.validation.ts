import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  @IsOptional()
  @IsIn(['development', 'test', 'production'])
  NODE_ENV?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  DB_HOST?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  FRONTEND_URL?: string;

  @IsString()
  @IsNotEmpty()
  DB_USER!: string;

  @IsString()
  @IsNotEmpty()
  DB_PASSWORD!: string;

  @IsString()
  @IsNotEmpty()
  DB_NAME!: string;

  /** Firma los tokens de sesión. */
  @IsString()
  @MinLength(32)
  JWT_SECRET!: string;

  @IsOptional()
  @Matches(/^\d+[smhd]$/)
  JWT_EXPIRES_IN?: string;

  /** Cuánto dura una sesión sin volver a iniciar (token de renovación). */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  REFRESH_TOKEN_DAYS?: number;

  /** Peticiones permitidas por ventana; ver `rate-limit.config.ts`. */
  @IsOptional()
  @IsInt()
  @Min(1)
  RATE_LIMIT_GENERAL?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  RATE_LIMIT_LOGIN?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  RATE_LIMIT_LOGIN_IP?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  RATE_LIMIT_REGISTER?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  RATE_LIMIT_FORGOT?: number;

  /** Servidor de correo. Sin `SMTP_HOST` los correos solo se registran en el log. */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  SMTP_HOST?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  SMTP_PORT?: number;

  @IsOptional()
  @IsIn(['true', 'false'])
  SMTP_SECURE?: string;

  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASSWORD?: string;

  /** Remitente de los correos, por ejemplo `Vendix <no-responder@tudominio.com>`. */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  MAIL_FROM?: string;

  /** Cuántos proxies hay delante de la API (0 si ninguno); así se lee la IP real. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5)
  TRUST_PROXY?: number;
}

/** Detiene el arranque si falta o está mal una variable. No imprime los valores. */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const env = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(env, { skipMissingProperties: false });

  if (errors.length > 0) {
    const names = errors.map((e) => e.property).join(', ');
    throw new Error(`Variables de entorno inválidas o faltantes: ${names}`);
  }
  return config;
}
