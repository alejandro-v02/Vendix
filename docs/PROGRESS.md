# Avance

## Semana 1, día 1 (15 dic)

- Monorepo con Angular 21 y NestJS 11, PostgreSQL 17 en Docker.
- Entidades `User`, `Business`, `BusinessMembership` y migración inicial.
- Probado: `GET /api/health` responde con la base arriba.

## Semana 1, día 2 (16 dic)

- Documentación: plan, requisitos, arquitectura, base de datos, API, decisiones y desarrollo local.
- Corregido: el índice de membresías estaba sobre `role` en vez de `business_id` (migración nueva).
- Corregido: la prueba e2e de la plantilla fallaba; ahora prueba el health check.
- Probado: e2e del backend (1/1), pruebas del frontend (2/2) y build del frontend.

## Semana 1, día 3 (adelantado)

- La API no arranca si falta o está mal una variable de entorno (3 pruebas unitarias).

## Pendiente

- Manejo centralizado de errores y pruebas unitarias del backend.
- Reemplazar la pantalla de bienvenida de Angular.
- Decidir el índice parcial para `email` y `slug` (ver DATABASE.md).
