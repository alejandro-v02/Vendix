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
| `product_variants` | business_id, product_id, name, sku, barcode, price, cost, min_stock, is_active | `(business_id, product_id)`; SKU y código de barras únicos por negocio entre no borradas y no nulos |
| `inventory_movements` | business_id, variant_id, type, quantity, unit_cost, reason, created_by | `(business_id, variant_id, created_at)` |
| `password_reset_tokens` | user_id, token_hash (SHA-256), expires_at, used_at | `token_hash` único; `user_id` |

Todas tienen `id` (UUID) y `created_at`; menos `refresh_tokens` y las tablas de tokens (`password_reset_tokens`, `email_verification_tokens`, `business_invitations`), también `updated_at` y `deleted_at` (borrado lógico). Los tokens de renovación se revocan (`revoked_at`) y se borran en cascada con la cuenta.

```
users 1 ──< business_memberships >── 1 businesses
businesses 1 ──< categories 1 ──< products 1 ──< product_variants 1 ──< inventory_movements
                                      (la categoría de un producto es opcional)
```

`categories`, `products` y `product_variants` llevan `business_id` (vienen de `TenantEntity`) y se leen solo con `TenantRepository`. Cada producto conserva al menos una variante; al crear productos antiguos, la migración de relleno les agrega `Único`. Al borrar una categoría sus productos quedan con `category_id` nulo; al borrar físicamente un producto, sus variantes y movimientos se eliminan en cascada.

En `product_variants`, `price` y `cost` son anulables para heredar los valores del producto. SKU y código de barras se pueden volver a usar después del borrado lógico. El SKU se normaliza a mayúsculas y sin espacios en la API.

`inventory_movements` registra cantidades enteras con signo; restricciones CHECK impiden cantidades cero, signos incompatibles con el tipo y ajustes sin razón. Los movimientos se consultan como un libro inmutable: no hay operaciones de edición ni borrado. El stock se calcula con `SUM(quantity)` agrupado por variante; no hay una columna de existencias que pueda desincronizarse. `unit_cost` es `numeric(14,2)` y solo se expone con `costs.view`.

## Convenciones

- **Fechas:** `timestamptz` en UTC; se muestran en la zona del negocio (`America/Bogota` por defecto).
- **Dinero:** `numeric(14,2)`, nunca `float`. Cada negocio tiene su moneda (`COP` por defecto).
- **Migraciones:** una migración por cambio; las ya publicadas no se editan.

## Entidades previstas

Role, Permission, ProductVariant, InventoryMovement, Customer, Supplier, Sale, SaleItem, Payment, Purchase, PurchaseItem, Expense, SubscriptionPlan, Subscription, AuditLog.

## Por resolver

- Los roles son un enum; los permisos configurables se modelan en la fase 2.
