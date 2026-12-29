# Instrucciones para el asistente del editor

Este es **Vendix**, un SaaS de gestión comercial e inventario para pequeños negocios en Colombia (COP). Monorepo: `apps/backend` (NestJS 11, TypeORM, PostgreSQL), `apps/frontend` (Angular 21, componentes standalone, signals) y `docs/`.

**Antes de escribir código lee [docs/GUIA-CONTINUACION.md](../docs/GUIA-CONTINUACION.md)**: dice qué construir cada día, con los commits sugeridos, y contiene las reglas del proyecto. Resumen de lo más importante:

- Nadie aparece como autor o colaborador salvo la persona dueña del repositorio: ningún `Co-Authored-By`, ni «Generated with…», ni el nombre de una herramienta en commits, README o archivos.
- Commits reales, en español, agrupados por tema (`feat(inventario): …`, `test(…)`, `docs: …`). Nunca vacíos ni inflados.
- Todo dato comercial lleva `business_id` y se lee con `TenantRepository`; cada recurso nuevo trae su prueba e2e de aislamiento entre dos negocios.
- Esquema solo con migraciones (`synchronize=false`); las ya subidas no se editan.
- Secretos solo en variables de entorno; no tocar el `.env`.
- Las tablas y los modales del frontend no tienen scroll: se pagina.
- Todo en verde antes de cada commit del área tocada y antes de subir (lint, pruebas, build).
- Documentar al cerrar el día en `docs/` (API, base de datos, decisiones, plan y avance).
