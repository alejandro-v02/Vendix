# Base de datos

PostgreSQL 17 con migraciones de TypeORM.

## Modelo actual

| Tabla | Columnas principales | Índices |
|---|---|---|
| `users` | email, password_hash, full_name, email_verified, is_platform_admin | `email` único |
| `businesses` | name, slug, currency, timezone, is_active | `slug` único |
| `business_memberships` | user_id, business_id, role (OWNER, ADMIN, MANAGER, EMPLOYEE) | único `(user_id, business_id)`; `business_id` |

Todas tienen `id` (UUID), `created_at`, `updated_at` y `deleted_at` (borrado lógico).

```
users 1 ──< business_memberships >── 1 businesses
```

## Convenciones

- **Fechas:** `timestamptz` en UTC; se muestran en la zona del negocio (`America/Bogota` por defecto).
- **Dinero:** `numeric(14,2)`, nunca `float`. Cada negocio tiene su moneda (`COP` por defecto).
- **Migraciones:** una migración por cambio; las ya publicadas no se editan.

## Entidades previstas

Role, Permission, Product, ProductVariant, Category, InventoryMovement, Customer, Supplier, Sale, SaleItem, Payment, Purchase, PurchaseItem, Expense, SubscriptionPlan, Subscription, AuditLog.

## Por resolver

- El índice único de `email` y `slug` incluye filas borradas lógicamente, así que no se pueden reutilizar. Decidir en la fase 2 si se usa un índice parcial (`WHERE deleted_at IS NULL`).
- Los roles son un enum; los permisos configurables se modelan en la fase 2.
