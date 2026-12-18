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
- Errores con formato único y sin detalles internos (2 pruebas unitarias y 1 e2e).

## Semana 1, día 4

- Angular Material 21 con la paleta de Vendix, temas claro y oscuro y estilo liquid glass.
- Portada propia en lugar de la bienvenida de Angular.
- Probado: 4 pruebas del frontend, build y revisión visual de ambos temas.

## Pendiente

- Decidir el índice parcial para `email` y `slug` (ver DATABASE.md).
