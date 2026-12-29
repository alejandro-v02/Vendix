# Base de datos

PostgreSQL 17 con migraciones de TypeORM.

## Modelo actual

| Tabla | Columnas principales | Índices |
|---|---|---|
| `users` | email, password_hash, full_name, email_verified, is_platform_admin | `email` único entre no borrados |
| `businesses` | name, slug, currency, timezone, is_active | `slug` único entre no borrados |
| `business_memberships` | user_id, business_id, role (OWNER, ADMIN, MANAGER, EMPLOYEE) | único `(user_id, business_id)`; `business_id` |
| `refresh_tokens` | user_id, token_hash (SHA-256), family_id, expires_at, revoked_at, user_agent | `token_hash` único; `user_id`; `family_id` |
| `email_verification_tokens` | user_id, token_hash (SHA-256), email, expires_at, used_at | `token_hash` único; `user_id` |
| `business_invitations` | business_id, email, role, token_hash (SHA-256), invited_by, expires_at, accepted_at | `token_hash` único; `business_id` |
| `categories` | business_id, name | `(business_id, name)` único entre no borradas |
| `products` | business_id, name, description, category_id, price, cost, is_active | `(business_id, name)` |
| `password_reset_tokens` | user_id, token_hash (SHA-256), expires_at, used_at | `token_hash` único; `user_id` |

Todas tienen `id` (UUID) y `created_at`; menos `refresh_tokens` y las tablas de tokens (`password_reset_tokens`, `email_verification_tokens`, `business_invitations`), también `updated_at` y `deleted_at` (borrado lógico). Los tokens de renovación se revocan (`revoked_at`) y se borran en cascada con la cuenta.

```
users 1 ──< business_memberships >── 1 businesses
businesses 1 ──< categories 1 ──< products   (la categoría de un producto es opcional)
```

`categories` y `products` llevan `business_id` (vienen de `TenantEntity`) y se leen solo con `TenantRepository`. Al borrar una categoría sus productos quedan con `category_id` nulo.

## Convenciones

- **Fechas:** `timestamptz` en UTC; se muestran en la zona del negocio (`America/Bogota` por defecto).
- **Dinero:** `numeric(14,2)`, nunca `float`. Cada negocio tiene su moneda (`COP` por defecto).
- **Migraciones:** una migración por cambio; las ya publicadas no se editan.

## Entidades previstas

Role, Permission, ProductVariant, InventoryMovement, Customer, Supplier, Sale, SaleItem, Payment, Purchase, PurchaseItem, Expense, SubscriptionPlan, Subscription, AuditLog.

## Por resolver

- Los roles son un enum; los permisos configurables se modelan en la fase 2.
