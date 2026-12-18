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

Hoy existen `core/theme` (tema claro y oscuro), `shared/theme-toggle` y los estilos globales en `src/styles` (tokens, Material y vidrio). Estructura objetivo:

`core/` (servicios únicos), `shared/` (componentes reutilizables), `layouts/` y `features/` (una carpeta por funcionalidad, con carga diferida).

## Multiempresa

Base de datos compartida y columna `business_id` en los recursos comerciales. El negocio activo se validará contra las membresías del usuario autenticado (fase 2).

## Infraestructura objetivo

Cloudflare Pages para el frontend; Railway o VPS para API y base de datos; almacenamiento compatible con S3. Todo por variables de entorno, para poder cambiar de proveedor.
