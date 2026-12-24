# Arquitectura

Monorepo con frontend y backend independientes. Un solo backend modular, sin microservicios.

```
apps/
  frontend/   Angular 21, SCSS
  backend/    NestJS 11, TypeORM
    src/
      common/     piezas compartidas
      config/     configuración
      database/   DataSource y migraciones
      modules/    un módulo por dominio
docs/
infrastructure/
docker-compose.yml   PostgreSQL 17
```

## Backend

- Módulos por dominio. Los controladores reciben y responden; la lógica de negocio vive en servicios.
- Prefijo global `/api`, documentación en `/api/docs`.
- `ValidationPipe` global: rechaza propiedades no declaradas.
- El esquema cambia solo con migraciones (`synchronize: false`).

## Frontend

Hoy existen:

- `core/theme`, `core/layout`, `core/navigation` y `core/routing` (tema, estado del panel móvil, destinos del menú y títulos de página).
- `layouts/shell`: menú lateral, barra superior y contenedor de páginas. En pantallas de menos de 900 px el menú es un panel.
- `shared/`: ícono, botón de tema y tarjeta "muy pronto".
- `features/`: inicio, inventario y ventas (por ahora solo anuncian el módulo), con carga diferida.
- `src/styles`: tokens, Material y vidrio.

Estructura objetivo:

`core/` (servicios únicos), `shared/` (componentes reutilizables), `layouts/` y `features/` (una carpeta por funcionalidad, con carga diferida).

## Conexión entre frontend y API

- En desarrollo, `ng serve` reenvía `/api` al backend (`proxy.conf.json`).
- En producción el frontend (Cloudflare Pages) y la API estarán en dominios distintos. La dirección se cambia con el token `API_URL` y el backend acepta los orígenes de `FRONTEND_URL` (CORS).
- Todo error HTTP llega a las pantallas como un `ApiError` con un mensaje legible.

## Multiempresa

Base de datos compartida y columna `business_id` en los recursos comerciales. El negocio activo llega en el encabezado `X-Business-Id` y `BusinessContextGuard` lo valida contra las membresías de la sesión. Los recursos comerciales extienden `TenantEntity` (columna `business_id`) y los servicios los consultan con `TenantRepository`, que fuerza el negocio en lecturas, altas y borrados.

## Infraestructura objetivo

Cloudflare Pages para el frontend; Railway o VPS para API y base de datos; almacenamiento compatible con S3. Todo por variables de entorno, para poder cambiar de proveedor.
