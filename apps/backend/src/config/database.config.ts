import { DataSourceOptions } from 'typeorm';
import { Business } from '../modules/businesses/business.entity';
import { BusinessInvitation } from '../modules/businesses/business-invitation.entity';
import { BusinessMembership } from '../modules/businesses/business-membership.entity';
import { EmailVerificationToken } from '../modules/auth/email-verification-token.entity';
import { PasswordResetToken } from '../modules/auth/password-reset-token.entity';
import { RefreshToken } from '../modules/auth/refresh-token.entity';
import { InventoryMovement } from '../modules/inventory/inventory-movement.entity';
import { Category } from '../modules/inventory/category.entity';
import { Product } from '../modules/inventory/product.entity';
import { ProductVariant } from '../modules/inventory/product-variant.entity';
import { User } from '../modules/users/user.entity';

export const ENTITIES = [
  User,
  Business,
  BusinessMembership,
  RefreshToken,
  PasswordResetToken,
  EmailVerificationToken,
  BusinessInvitation,
  Category,
  Product,
  ProductVariant,
  InventoryMovement,
];

/** Opciones únicas de conexión, compartidas por la app y la CLI de migraciones. */
export function buildDataSourceOptions(
  env: NodeJS.ProcessEnv,
): DataSourceOptions {
  return {
    type: 'postgres',
    host: env.DB_HOST ?? 'localhost',
    port: Number(env.DB_PORT ?? 5432),
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    entities: ENTITIES,
    migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
    synchronize: false, // nunca en producción: el esquema cambia solo con migraciones
    migrationsRun: false,
  };
}
