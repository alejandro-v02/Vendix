# Guía de continuación: Fase 3, días 2 a 5

Esta guía es para quien continúe el proyecto durante cuatro días de trabajo. Léela completa antes de escribir código. Cubre los días 2 a 5 de las semanas 4 y 5 de [PLAN.md](PLAN.md); los días 6 y 7 se hacen después.

Estado de partida (lo que ya existe y funciona):

- Backend con registro, sesiones, roles, equipo, invitaciones y recuperación de contraseña.
- **Día 1 de la Fase 3 hecho:** `categories` y `products` en la API (`/api/categories`, `/api/products`) con permisos, costo oculto sin `costs.view`, paginación en servidor y aislamiento entre negocios. Es el modelo a imitar: `apps/backend/src/modules/inventory/`.
- Frontend con acceso real, equipo real (`features/team/team-live.ts` es el modelo a imitar) y el resto de pantallas todavía con datos de ejemplo (`core/data/demo-store.ts`).

## Reglas que no se rompen

1. **Nadie que no sea la persona dueña del repositorio aparece como autor ni colaborador.** Ningún commit, README, archivo o PR lleva `Co-Authored-By`, «Generated with…» ni el nombre de una herramienta o asistente. Si el editor añade una línea así al mensaje del commit, bórrala antes de confirmar.
2. **Los commits son reales:** cada uno es un cambio completo y con sentido (código + su prueba, o un documento). Nunca commits vacíos, inflados, partidos artificialmente ni con fecha cambiada. Las listas de commits de cada día son una guía de cómo se parte el trabajo de forma natural; si algo se junta o se separa de otra manera, está bien, pero el día se cierra con **al menos 10 commits** porque el trabajo da para eso.
3. **No subas commits pequeños sueltos:** agrupa por tema (una entidad con su migración, un servicio, un grupo de pruebas…).
4. Mensajes en español, estilo `tipo(ámbito): qué cambia y por qué`. Tipos: `feat`, `fix`, `test`, `docs`, `refactor`. Ejemplo: `feat(inventario): variantes de producto con SKU y código de barras únicos por negocio`.
5. **Secretos solo en variables de entorno.** El `.env` de la raíz es de la persona dueña: no se sube ni se modifica; los nombres nuevos van en `.env.example`.
6. **`synchronize` siempre falso:** todo cambio de esquema es una migración. Una migración ya subida **nunca se edita**; se crea otra.
7. **Todo dato comercial lleva `business_id`** (extiende `TenantEntity`) y se lee y escribe solo con `TenantRepository`. Un id de otro negocio responde 404. Cada recurso nuevo lleva su prueba e2e de aislamiento entre dos negocios.
8. **Nada avanza con pruebas rojas.** Antes de cada commit del día: lint y pruebas del área que tocaste. Antes de subir: todo (ver «Comandos»).
9. **Las tablas y los modales del frontend no tienen scroll** (prohibido): se pagina, y los modales deben caber en cualquier pantalla (revisar móvil 360×640, tablet y escritorio).
10. Los estilos aprobados no se cambian sin preguntar (ver «Frontend»).

## Cómo está hecho el backend (patrones a copiar)

- Carpeta por módulo: `apps/backend/src/modules/<modulo>/` con `*.entity.ts`, `*.service.ts`, `*.controller.ts`, `dto/`, `*.module.ts`, pruebas `*.spec.ts` junto al código y las e2e en `apps/backend/test/*.e2e-spec.ts`.
- Entidades de datos comerciales extienden `TenantEntity` (`common/tenancy/tenant.entity.ts`: `id`, `businessId`, `createdAt`, `updatedAt`, `deletedAt`). Se registran en `ENTITIES` de `src/config/database.config.ts`.
- Servicios: reciben `BusinessContext` (`{ businessId, role }`) y crean `new TenantRepository(repo, context.businessId)` por petición. Para consultas con joins o sumas usan `createQueryBuilder` **filtrando siempre por `business_id`** (ejemplo: `CategoriesService.list`).
- Controladores: `@UseGuards(AuthGuard)` a nivel de clase y `@RequirePermission(Permission.X)` por ruta. `@CurrentBusiness()` entrega el contexto. Permisos ya definidos en `modules/businesses/permissions.ts`: `inventory.view` (todos los roles), `inventory.manage`, `costs.view` (MANAGER en adelante).
- DTOs con `class-validator`, mensajes en español, y `@ApiProperty`/`@ApiPropertyOptional`. El `ValidationPipe` global rechaza campos desconocidos (400). Usa `trimText` de `dto/category.dto.ts` para limpiar textos.
- Dinero: `numeric(14,2)` con `moneyTransformer` (`product.entity.ts`); en la API viaja como número. Nunca `float`.
- Errores: 400 datos inválidos, 403 sin permiso, 404 no existe **o es de otro negocio**, 409 conflicto (duplicados). Los duplicados se atrapan con `isUniqueViolation` (`common/database-errors.ts`) además de comprobarlos antes.
- Swagger: `@ApiOperation` y respuestas de error en cada ruta, y la prueba `test/swagger.e2e-spec.ts` lista las rutas nuevas.
- Borrado: lógico (`deleted_at`). Los índices únicos son parciales (`WHERE deleted_at IS NULL`) para poder reutilizar nombres.

### Migraciones (paso a paso)

```bash
cd apps/backend
npm run migration:generate -- src/database/migrations/NombreCorto   # genera el archivo
npm run migration:run      # aplica
npm run migration:revert   # revierte (hay que probar que baja bien)
npm run migration:run      # vuelve a aplicar
```

No formatees con Prettier el archivo de migración generado: déjalo como lo generó TypeORM (si el editor lo reformatea al guardar, desactiva esa opción para `src/database/migrations/`). Revisa siempre el SQL generado antes de confirmarlo. Para datos existentes (relleno) añade el `INSERT … SELECT` a mano dentro de la misma migración y pruébalo con datos reales.

## Comandos

```bash
# Base de datos (Windows: abrir Docker Desktop primero y esperar ~1 min a que esté "healthy")
docker ps

# Backend (carpeta apps/backend)
npx jest                                        # unitarias
npx jest --config test/jest-e2e.json            # e2e (necesitan la base arriba)
npx jest --config test/jest-e2e.json test/nombre   # una sola
npx eslint src test
npx nest build

# Frontend (carpeta apps/frontend)
npx tsc --noEmit -p tsconfig.app.json
npx tsc --noEmit -p tsconfig.spec.json
npx ng test --watch=false
npx ng build
```

Si un e2e falla de golpe con «Driver not Connected», casi siempre es que la base aún está arrancando: espera y repite.

Al terminar cada día: `git push origin main` desde la raíz.

## Documentación al cerrar cada día (cuenta como commits)

- `docs/api/API.md`: rutas nuevas con su tabla.
- `docs/database/DATABASE.md`: tablas nuevas y sus índices.
- `docs/decisions/DECISIONS.md`: una fila por decisión de diseño (la última es la **62**; sigue en la 63).
- `docs/PLAN.md`: marcar el día como «Hecho».
- `docs/PROGRESS.md`: una sección `## Semana N, día M` con qué se hizo y cómo se probó (con los números reales de pruebas).
- Los archivos de `docs/` usan saltos de línea LF; no los conviertas a CRLF.

---

## Día 2: variantes, SKU y código de barras

**Objetivo:** un producto puede tener variantes (talla, color…) con SKU y código de barras únicos por negocio, y el costo/precio puede ser propio de cada variante.

### Decisiones de diseño (ya tomadas, no reabrir)

- **Todo producto tiene al menos una variante.** Al crear un producto sin variantes se crea sola una variante «Único». Así el stock (día 3) y las ventas siempre apuntan a una variante.
- `product_variants` (extiende `TenantEntity`): `product_id` (FK, `ON DELETE CASCADE`), `name` (hasta 100; ej. «M / Rojo»), `sku` (hasta 60, opcional), `barcode` (hasta 64, opcional), `price` (opcional: si es nulo se usa el del producto), `cost` (opcional: si es nulo se usa el del producto), `min_stock` (entero ≥ 0, por defecto 0; se usa en el día 4), `is_active`.
- Únicos **por negocio** entre las no borradas: `(business_id, sku)` y `(business_id, barcode)`, solo cuando no son nulos (`WHERE deleted_at IS NULL AND sku IS NOT NULL`). El SKU se compara sin distinguir mayúsculas (guárdalo en mayúsculas y sin espacios).
- Un producto no puede quedarse sin variantes: borrar la última responde 409.
- El costo de la variante (y el efectivo) sigue las mismas reglas que el del producto: solo se ve y se cambia con `costs.view`.
- El `price` efectivo de una variante es `variant.price ?? product.price`.

### Rutas

| Ruta | Permiso | Qué hace |
|---|---|---|
| `GET /api/products/:productId/variants` | `inventory.view` | Variantes del producto |
| `POST /api/products/:productId/variants` | `inventory.manage` | Crea una variante |
| `PATCH /api/products/:productId/variants/:id` | `inventory.manage` | Edita lo enviado |
| `DELETE /api/products/:productId/variants/:id` | `inventory.manage` | Borrado lógico; 409 si es la última |
| `GET /api/variants/lookup?code=` | `inventory.view` | Busca por SKU **o** código de barras exactos (lo usará el punto de venta); 404 si no hay |

Además, `GET /api/products` y `GET /api/products/:id` pasan a incluir `variants` (con `effectivePrice` y, solo con `costs.view`, `effectiveCost`). Mantén los campos actuales para no romper el frontend.

### Commits sugeridos (≥ 10)

1. `feat(inventario): entidad de variantes con SKU y código de barras únicos por negocio` (entidad + registro en `ENTITIES`).
2. `feat(inventario): migración de variantes` (genera, aplica, revierte, aplica).
3. `feat(inventario): migración que crea la variante «Único» de los productos existentes` (relleno con `INSERT … SELECT`; segunda migración, probada con productos ya creados).
4. `feat(inventario): validación de variantes y normalización del SKU` (DTOs).
5. `feat(inventario): servicio de variantes: crear, editar, borrar y no dejar un producto sin variantes`.
6. `feat(inventario): crear un producto crea su variante «Único» en la misma transacción` (cambia `ProductsService.create`; los productos devuelven `variants`).
7. `test(inventario): pruebas del servicio de variantes y del producto con variantes`.
8. `feat(inventario): rutas de variantes y búsqueda por código` (controlador + módulo).
9. `test(inventario): e2e de variantes: SKU y código repetidos, permisos y costo oculto`.
10. `test(inventario): e2e de aislamiento de variantes y del lookup entre negocios`.
11. `docs(api): Swagger de variantes y su prueba`.
12. `docs: variantes en API, base de datos, decisiones, plan y avance`.

**Hecho cuando:** SKU/código repetidos en el mismo negocio → 409, el mismo SKU en otro negocio → 201, lookup solo encuentra lo propio, todo en verde, migraciones probadas, docs al día, subido.

---

## Día 3: movimientos de inventario

**Objetivo:** el stock no se guarda en un campo: es la **suma de los movimientos** de cada variante. Los movimientos no se editan ni se borran; un error se corrige con otro movimiento.

### Decisiones de diseño

- `inventory_movements` (extiende `TenantEntity` pero **sin** `updated_at`/`deleted_at` lógicos: es inmutable; si la clase base obliga a esas columnas, aceptable, pero ninguna ruta las modifica): `variant_id` (FK), `type` (enum `INITIAL`, `PURCHASE`, `SALE`, `RETURN`, `ADJUSTMENT`), `quantity` (entero **con signo**: positivo entra, negativo sale; nunca 0), `unit_cost` (opcional, `numeric(14,2)`, solo se lee con `costs.view`), `reason` (texto hasta 200, obligatorio en `ADJUSTMENT`), `created_by` (id de la persona).
- Reglas de signo: `INITIAL`, `PURCHASE` y `RETURN` solo positivos; `SALE` solo negativos; `ADJUSTMENT` cualquiera.
- **El stock nunca queda negativo.** Registrar un movimiento se hace en una transacción que bloquea la fila de la variante (`SELECT … FOR UPDATE`), suma el stock actual y rechaza con 409 («No hay stock suficiente») si el resultado sería < 0. Prueba la concurrencia: dos salidas simultáneas de la última unidad, solo una pasa.
- Índice `(business_id, variant_id, created_at)`.
- `stock` aparece en variantes y productos (en productos, la suma de sus variantes) calculado con una sola consulta agregada para toda la página (nada de una consulta por producto).
- Crear una variante o un producto acepta `initialStock` (entero ≥ 0): si es > 0 crea un movimiento `INITIAL`.

### Rutas

| Ruta | Permiso | Qué hace |
|---|---|---|
| `POST /api/inventory/movements` `{ variantId, type, quantity, unitCost?, reason? }` | `inventory.manage` | Registra un movimiento (201). `unitCost` solo con `costs.view`. |
| `GET /api/inventory/movements?variantId&type&page&limit` | `inventory.view` | Historial paginado, el más reciente primero; incluye nombre de producto y variante y quién lo hizo. `unitCost` solo con `costs.view`. |
| `GET /api/inventory/stock?page&limit&search` | `inventory.view` | Variantes con su stock actual, paginado. |

### Commits sugeridos (≥ 10)

1. `feat(inventario): entidad de movimientos de inventario inmutables` 
2. `feat(inventario): migración de movimientos con su índice`
3. `feat(inventario): reglas de signo por tipo de movimiento` (función pura + `*.spec.ts`)
4. `test(inventario): pruebas de las reglas de signo`
5. `feat(inventario): servicio que registra movimientos en transacción y rechaza stock negativo`
6. `feat(inventario): stock calculado como suma de movimientos para variantes y productos` (una consulta agregada por página)
7. `feat(inventario): existencias iniciales al crear productos y variantes`
8. `test(inventario): pruebas unitarias del servicio de movimientos`
9. `feat(inventario): rutas de movimientos, historial y existencias`
10. `test(inventario): e2e de movimientos: permisos, signos, stock insuficiente y costo oculto`
11. `test(inventario): e2e de concurrencia (dos salidas a la vez) y de aislamiento entre negocios`
12. `docs: movimientos de inventario en API, base de datos, Swagger, decisiones, plan y avance`

**Hecho cuando:** el stock sale siempre de la suma, no hay forma de dejarlo negativo (ni con peticiones simultáneas), el historial pagina, todo en verde, migración probada, docs al día, subido.

---

## Día 4: alertas de stock bajo, filtros y resumen

**Objetivo:** que el panel de inventario pueda mostrar alertas, un resumen y filtros potentes sin traer todo al navegador.

### Qué construir

- **Estado de stock** por variante: `OUT` (stock ≤ 0), `LOW` (0 < stock ≤ `min_stock` y `min_stock > 0`), `OK`. Se calcula en SQL, no en memoria.
- `GET /api/products` suma filtros: `stockStatus=OK|LOW|OUT` (un producto cuenta si alguna de sus variantes cumple), `sort=name|price|stock` y `order=asc|desc`, y la búsqueda `search` también encuentra por SKU o código de barras de sus variantes. Todos validados (400 con valores desconocidos). El orden siempre lleva un desempate por `id` para que la paginación sea estable.
- `GET /api/inventory/alerts?page&limit` (`inventory.view`): variantes en `LOW` u `OUT`, las agotadas primero.
- `GET /api/inventory/summary` (`inventory.view`): `{ products, variants, units, lowStock, outOfStock }` y, **solo con `costs.view`**, `inventoryValue` (suma de stock × costo efectivo). Una sola consulta agregada por cifra, sin bucles.
- Índices que haga falta (revisa con `EXPLAIN` que las consultas del listado y las alertas no hagan recorridos completos innecesarios con unos 2.000 productos; documenta lo que mediste en `PROGRESS.md`).
- `PATCH` de variante ya permite `minStock` (día 2); asegúrate de validar que sea entero ≥ 0.

### Commits sugeridos (≥ 10)

1. `feat(inventario): estado de stock (agotado, bajo, normal) calculado en SQL`
2. `test(inventario): pruebas del cálculo del estado de stock`
3. `feat(inventario): filtro por estado de stock en el listado de productos`
4. `feat(inventario): orden por nombre, precio o stock con desempate estable`
5. `feat(inventario): la búsqueda encuentra también por SKU y código de barras`
6. `feat(inventario): ruta de alertas de stock bajo y agotado`
7. `feat(inventario): ruta de resumen con valor del inventario solo para quien ve costos`
8. `feat(inventario): índices para el listado y las alertas` (migración probada) 
9. `test(inventario): e2e de filtros, orden y paginación estable`
10. `test(inventario): e2e de alertas y resumen: permisos, costo oculto y aislamiento`
11. `docs(api): Swagger de alertas, resumen y nuevos filtros con su prueba`
12. `docs: alertas y resumen en API, decisiones, plan y avance (con las mediciones)`

**Hecho cuando:** con datos de prueba (crea unos cientos en un e2e o script de la prueba) los listados responden rápido, el empleado no ve `inventoryValue` ni costos, paginación estable, todo en verde, subido.

---

## Día 5: inventario en el frontend con la API real

**Objetivo:** la pantalla Inventario muestra datos reales del negocio (solo lectura; crear y editar es el día 6). En modo demostración sigue como hasta ahora con `DemoStore`.

### Patrón a copiar

- `core/team/team.api.ts` (cliente HTTP con tipos y `inject(API_URL)`; el interceptor ya manda token y `X-Business-Id`) y `features/team/team-live.ts` (componente «live» con carga, error con «Reintentar», lista paginada y estados vacíos). La pantalla `Team` muestra `TeamLive` salvo en modo demo: haz lo mismo en `features/inventory/inventory.ts` (el componente actual queda para la demo; crea `inventory-live.ts`).
- Pruebas del cliente HTTP con `HttpTestingController` (ver `team.api.spec.ts`) y del componente como en `team-live.spec.ts`. Los `<dialog>` y `matchMedia` ya se simulan en las pruebas.

### Qué construir

1. `core/inventory/inventory.api.ts`: tipos (`Category`, `Product`, `Variant`, `StockStatus`, `Page<T>`, `Summary`, `Alert`) y servicios con `list`, filtros y paginación del servidor; `categories()`, `summary()`, `alerts()`.
2. `features/inventory/inventory-live.ts`:
   - Tarjetas de resumen arriba (productos, unidades, stock bajo, agotados y, **solo si el rol tiene `costs.view`**, valor del inventario) con el componente `app-stat-card`.
   - Búsqueda con espera de ~300 ms, filtro de categoría, filtro de estado de stock y orden.
   - Tabla paginada **por el servidor** con `app-pager` y `injectPageSize()` (9/12/16 por página según la pantalla). **Sin scroll en la tabla.**
   - Columnas: producto (con categoría), variantes (cantidad), precio (`cop` pipe), stock con `app-status-pill` (tonos: bueno/ámbar/malo según estado) y, solo con `costs.view`, costo.
   - Estados: cargando (`app-skeleton`/`app-loading`), error con «Reintentar», vacío (`app-empty-state`) y «sin resultados» para filtros.
   - Panel o sección de **alertas** (agotados y bajo stock) con acceso rápido.
   - Los botones de crear/editar **no** se implementan hoy (día 6); no los muestres.
3. Revisar en móvil (360×640), tablet y escritorio 1366×768: sin scroll en tabla ni en modales, hover sin recortes (deja espacio para el levantado de las tarjetas).

### Estilos (ya aprobados, no cambiar sin preguntar)

- Tema oscuro: negro y grises (el azul solo de acento); claro: colores vivos.
- Botones principales y menú con degradado azul→violeta (excepto «Cobrar» del punto de venta, azul sólido).
- Animaciones suaves tipo iOS (resortes), tooltips con desenfoque de vidrio sin sombras, modales «esmerilados».
- Reutiliza los componentes de `src/app/shared/`, las variables `--vx-*` y las clases `vx-glass`, `vx-stagger`, `vx-action`.

### Commits sugeridos (≥ 10)

1. `feat(frontend): tipos y cliente HTTP del catálogo (productos, categorías, resumen y alertas)`
2. `test(frontend): pruebas del cliente HTTP del catálogo`
3. `feat(frontend): barra de búsqueda y filtros del inventario con espera antes de consultar`
4. `feat(frontend): tarjetas de resumen del inventario con el valor solo para quien ve costos`
5. `feat(frontend): tabla de productos paginada desde el servidor`
6. `feat(frontend): estados de stock con colores y etiquetas en la tabla`
7. `feat(frontend): estados de carga, error con reintento y vacíos del inventario`
8. `feat(frontend): sección de alertas de stock bajo y agotado`
9. `feat(frontend): el inventario real reemplaza al de demostración salvo en modo demo`
10. `test(frontend): pruebas del inventario real: carga, filtros, paginación, error y rol sin costos`
11. `fix(frontend): ajustes de móvil y tablet del inventario` (solo si encontraste algo real al revisar)
12. `docs: inventario con la API real en el avance, plan y decisiones`

**Hecho cuando:** `ng test`, `ng build`, `tsc` limpios; recorrido real en el navegador contra la API (registrar, crear negocio, crear productos por la API o con un script, verlos en pantalla, filtrar, paginar, entrar como EMPLOYEE y comprobar que no ve costos); sin scroll en 360×640; subido.

---

## Lo que queda para después (no hacerlo ahora)

- **Día 6:** crear y editar productos, variantes y movimientos desde el panel (formularios en modales que no hacen scroll).
- **Día 7:** importar productos desde CSV y cierre de la Fase 3.
- Luego: ventas, compras, clientes, gastos, reportes, tienda pública, planes y despliegue.

## Si algo no está claro

- Decisión de diseño que no cubre esta guía: elige la opción más simple que respete las reglas, y anótala como una fila nueva en `DECISIONS.md` con su porqué.
- Una prueba existente se rompe por tu cambio: arréglala **antes** de seguir; no desactives pruebas.
- Mira cómo lo hizo el día 1 (`apps/backend/src/modules/inventory/` y `apps/backend/test/categories.e2e-spec.ts`, `products.e2e-spec.ts`, `products-tenancy.e2e-spec.ts`): es el patrón a seguir para entidades, servicios, controladores y pruebas.
