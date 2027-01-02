# API

Base: `/api`. Documentación interactiva (Swagger): `/api/docs`.

## GET /api/health

Comprueba que la API y la base de datos responden.

```json
{ "status": "ok", "database": "up", "time": "2026-12-16T12:00:00.000Z" }
```

## POST /api/auth/register

Crea una cuenta. Responde 201.

```json
{ "email": "ana@ejemplo.com", "password": "mínimo 8 caracteres", "fullName": "Ana Gómez" }
```

```json
{ "id": "uuid", "email": "ana@ejemplo.com", "fullName": "Ana Gómez" }
```

Errores: 400 si algún dato no es válido o sobra un campo; 409 si el correo ya existe. El correo se guarda en minúsculas y sin espacios.

## POST /api/auth/login

Recibe `email` y `password`. Responde 200:

```json
{ "accessToken": "jwt", "refreshToken": "token opaco de 43 caracteres", "user": { "id": "uuid", "email": "ana@ejemplo.com", "fullName": "Ana Gómez" } }
```

Un correo inexistente y una contraseña incorrecta responden el mismo 401. Demasiados intentos responden 429 (ver [Límite de intentos](#límite-de-intentos)).

## Sesión: dos tokens

- `accessToken`: JWT que dura **15 minutos**. Va en `Authorization: Bearer …` en cada petición.
- `refreshToken`: token opaco que dura **30 días**. Solo sirve para pedir tokens nuevos. En la base de datos se guarda su huella SHA-256, nunca el token.

Cada vez que se usa el `refreshToken` se entrega uno nuevo y el anterior deja de servir (**rotación**). Si alguien presenta un token que ya se había usado, se asume que fue robado y se cierra **toda la sesión** de ese inicio: tanto quien lo robó como la víctima deben volver a iniciar sesión. Un token usado hace menos de 10 segundos solo se rechaza (un doble clic o dos pestañas renovando a la vez no cierran la sesión).

El token de acceso es un JWT sin estado: tras cerrar sesión puede seguir valiendo hasta 15 minutos; por eso dura tan poco.

## POST /api/auth/refresh

```json
{ "refreshToken": "…" }
```

Responde 200 con el mismo cuerpo que el inicio de sesión (tokens nuevos y el usuario). 401 si el token no existe, venció, ya se usó, o la cuenta ya no existe; 400 si no tiene la forma de un token.

## POST /api/auth/logout

Cierra la sesión del dispositivo: recibe `{ "refreshToken": "…" }` y responde siempre 204, exista o no el token (no revela cuáles existen). Las sesiones de otros dispositivos siguen abiertas.

## POST /api/auth/logout-all

Requiere sesión. Cierra las sesiones de la persona en todos sus dispositivos. Responde 204.

## GET /api/auth/me

Devuelve la cuenta de la sesión. Requiere `Authorization: Bearer <accessToken>`; sin un token válido responde 401.

## POST /api/businesses

Crea un negocio y deja a quien lo crea como `OWNER`. Requiere sesión. El negocio y su membresía se guardan en una sola transacción.

```json
{ "name": "Tienda La Esquina", "slug": "la-esquina", "currency": "COP", "timezone": "America/Bogota" }
```

Solo `name` es obligatorio (2 a 150 caracteres). El resto es opcional:

- `slug`: dirección de la tienda (3 a 80 caracteres: minúsculas, números y guiones). Si se omite se genera desde el nombre y, si ya existe, se agrega un número (`tienda`, `tienda-2`…). Si se envía y está ocupada responde 409.
- `currency`: 3 letras, por defecto `COP`.
- `timezone`: zona horaria válida, por defecto `America/Bogota`.

Responde 201:

```json
{ "id": "uuid", "name": "Tienda La Esquina", "slug": "la-esquina", "currency": "COP", "timezone": "America/Bogota", "role": "OWNER" }
```

## GET /api/businesses

Los negocios activos a los que pertenece la sesión, del más reciente al más antiguo, con el rol de la persona en cada uno. Nadie ve los negocios de otra persona.

## Negocio activo (`X-Business-Id`)

Toda ruta que trabaja con los datos de un negocio indica en cuál con el encabezado `X-Business-Id: <id del negocio>`, además del token. El servidor comprueba que la sesión pertenezca a ese negocio; el rol sale de esa membresía, no del token.

| Caso | Respuesta |
|---|---|
| Sin token válido | 401 |
| Falta el encabezado o no es un identificador | 400 |
| El negocio no existe, está desactivado, o la persona no pertenece a él | 404 "Negocio no encontrado" (la misma respuesta en los cuatro casos, para no revelar qué negocios existen) |

## GET /api/businesses/current

El negocio activo (el del encabezado) con el rol de quien pregunta y la lista de permisos de ese rol. El frontend la usa para mostrar solo lo que se puede hacer; el backend vuelve a comprobarlo en cada ruta.

```json
{ "id": "…", "name": "Tienda La Esquina", "slug": "la-esquina", "currency": "COP", "timezone": "America/Bogota", "role": "MANAGER",
  "permissions": ["sales.charge", "sales.void", "inventory.view", "inventory.manage", "…"] }
```

## PATCH /api/businesses/current

Cambia `name`, `currency` o `timezone` del negocio activo (se envía solo lo que cambia; al menos un dato). Permiso `business.settings`: OWNER y ADMIN. La dirección de la tienda (`slug`) no se puede cambiar: rompería los enlaces que los clientes ya tienen, y enviarla responde 400. Responde 200 con el mismo cuerpo que `GET /current`.

## DELETE /api/businesses/current

Elimina el negocio activo (borrado lógico). Permiso `business.delete`: solo OWNER. Hay que confirmar con el nombre exacto:

```json
{ "confirmName": "Tienda La Esquina" }
```

Responde 204. Si el nombre no coincide, 400. Después de eliminarlo nadie puede entrar a ese negocio (404) y su dirección queda libre.

## Equipo del negocio (`/api/businesses/current/members`)

Requieren sesión, `X-Business-Id` y el permiso `team.manage` (ADMIN y OWNER).

| Ruta | Qué hace |
|---|---|
| `GET` | Lista al equipo: `id` de la membresía, `userId`, `email`, `fullName`, `role`, `joinedAt` e `isYou`. El dueño va primero. |
| `POST` `{ email, role }` | Agrega a una persona **que ya tiene cuenta**. `role`: `ADMIN`, `MANAGER` o `EMPLOYEE`. 404 si no hay cuenta con ese correo, 409 si ya está en el equipo. |
| `PATCH /:id` `{ role }` | Cambia el rol de un miembro. |
| `DELETE /:id` | Quita al miembro (204). Pierde el acceso en su siguiente petición. |

Reglas (`canAssignRole`): el OWNER es único e intocable; nadie cambia su propio rol ni se quita a sí mismo; nadie da un rol superior al suyo ni toca a quien tiene su mismo rol o uno mayor (un ADMIN no toca a otro ADMIN). Rompen la regla con 403. Un miembro de otro negocio responde 404.

## Invitaciones por correo

`POST /api/businesses/current/members` con un correo **sin cuenta** responde **202** con una invitación (`invitation: true`) y le envía un correo; con cuenta sigue respondiendo 201 con el miembro. Una sola invitación pendiente por correo: invitar de nuevo reemplaza a la anterior. Vale 7 días y solo se guarda la huella del token.

| Ruta | Qué hace |
|---|---|
| `GET /api/businesses/current/members/invitations` | Pendientes (necesita `team.manage`). |
| `DELETE /api/businesses/current/members/invitations/:id` | Cancelarla (204). No se cancelan las de un rol superior al propio. |
| `GET /api/invitations/preview?token=` | Público: negocio, rol y quién invitó, para mostrarlo antes de iniciar sesión. |
| `POST /api/invitations/accept` `{ token }` | Con sesión de la cuenta **del correo invitado** (403 si es otra). Crea la membresía con el rol invitado y marca el correo como confirmado. |

## Categorías (`/api/categories`)

Requieren sesión y `X-Business-Id`. Ver las categorías pide `inventory.view` (todos los roles); crear, renombrar y borrar pide `inventory.manage` (MANAGER, ADMIN y OWNER).

| Ruta | Qué hace |
|---|---|
| `GET` | Lista ordenada por nombre: `id`, `name` y `productCount`. |
| `POST` `{ name }` | Crea una categoría (hasta 80 caracteres; se recortan los espacios). 409 si ya existe ese nombre en el negocio, sin importar mayúsculas. |
| `PATCH /:id` `{ name }` | Cambia el nombre (mismas reglas). |
| `DELETE /:id` | Borra la categoría (204). Sus productos no se borran: quedan sin categoría. |

## Productos (`/api/products`)

Mismos permisos: ver con `inventory.view`, crear, editar y borrar con `inventory.manage`.

| Ruta | Qué hace |
|---|---|
| `GET ?page&limit&search&categoryId&active` | Página de productos ordenados por nombre: `{ items, total, page, limit, pages }`. `limit` va de 1 a 50 (12 por defecto); `search` busca en el nombre; `active=true\|false` filtra por estado. |
| `GET /:id` | Un producto. |
| `POST` | `{ name, price, description?, categoryId?, cost?, isActive?, initialStock? }`. `price` y `cost` son números ≥ 0 con hasta 2 decimales; `initialStock` es entero ≥ 0 y, si es mayor que cero, crea un movimiento `INITIAL`. Crea en la misma transacción una variante `Único`; la respuesta incluye `variants` y `stock`. 400 si la categoría no existe en el negocio. |
| `PATCH /:id` | Cambia solo los campos enviados; `categoryId: null` quita la categoría. |
| `DELETE /:id` | Borrado lógico (204). |

El **costo** es sensible: `cost` solo aparece en las respuestas para quien tiene `costs.view` (MANAGER, ADMIN y OWNER), y enviarlo sin ese permiso responde 403. Un id de otro negocio responde 404, igual que uno que no existe.

Los listados y el detalle de productos incluyen sus variantes en `variants`. Cada una informa `id`, `productId`, `name`, `sku`, `barcode`, `price`, `effectivePrice`, `stock`, `minStock` e `isActive`; `effectivePrice` es el precio propio o, si es nulo, el del producto. `stock` es la suma de sus movimientos. El producto también devuelve `stock`, la suma de sus variantes. `effectiveCost` solo aparece con `costs.view` y usa la misma regla de herencia.

## Variantes (`/api/products/:productId/variants`)

Requieren sesión y `X-Business-Id`. Listar requiere `inventory.view`; crear, editar y borrar requiere `inventory.manage`.

| Ruta | Qué hace |
|---|---|
| `GET /api/products/:productId/variants` | Lista las variantes del producto, ordenadas por creación. Un producto ajeno o inexistente responde 404. |
| `POST /api/products/:productId/variants` | Crea `{ name, sku?, barcode?, price?, cost?, minStock?, isActive?, initialStock? }`. Nombre hasta 100 caracteres, SKU hasta 60, código de barras hasta 64; precios y costos admiten hasta 2 decimales, y `minStock` e `initialStock` son enteros ≥ 0. Si `initialStock` es mayor que cero se registra un movimiento `INITIAL` en la misma transacción. |
| `PATCH /api/products/:productId/variants/:id` | Cambia solo los campos enviados. Enviar `price: null`, `cost: null`, `sku: null` o `barcode: null` elimina el valor propio; precio y costo vuelven a heredarse cuando corresponda. |
| `DELETE /api/products/:productId/variants/:id` | Borrado lógico (204). Responde 409 si es la última variante del producto. |
| `GET /api/variants/lookup?code=` | Busca el SKU o código de barras exactos dentro del negocio activo. Para SKU se quitan espacios y no se distinguen mayúsculas; 404 si no existe. |

El SKU se guarda en mayúsculas y sin espacios. SKU y código de barras son únicos por negocio entre variantes no borradas, pero pueden repetirse en negocios distintos. Un duplicado en el mismo negocio responde 409. En la respuesta de lookup también viene `productName` y el stock actual. El costo efectivo nunca se entrega ni se puede cambiar sin `costs.view`; intentarlo responde 403.

## Movimientos y stock (`/api/inventory`)

Las rutas requieren sesión y `X-Business-Id`. Crear movimientos requiere `inventory.manage`; consultar historial y existencias requiere `inventory.view`.

| Ruta | Qué hace |
|---|---|
| `POST /api/inventory/movements` | `{ variantId, type, quantity, unitCost?, reason? }`. Registra y devuelve el movimiento con el stock resultante. |
| `GET /api/inventory/movements?variantId&type&page&limit` | Historial paginado, más reciente primero; incluye producto, variante, usuario creador y stock actual. `limit` va de 1 a 50 (12 por defecto). |
| `GET /api/inventory/stock?page&limit&search` | Variantes paginadas con producto, SKU, código de barras y stock actual; `search` busca en producto, variante y códigos. |

El stock no se guarda como una columna: es la suma de `quantity` de los movimientos de la variante. `quantity` es entero con signo y nunca cero: `INITIAL`, `PURCHASE` y `RETURN` solo aceptan cantidades positivas; `SALE`, negativas; `ADJUSTMENT`, cualquiera de los dos signos y una `reason` obligatoria. Una salida que dejaría el stock negativo responde 409. Cada registro bloquea la variante dentro de una transacción, por lo que las salidas concurrentes no pueden vender la misma última unidad. Los movimientos no se editan ni borran; un error se corrige con otro ajuste. `unitCost` solo aparece y se puede enviar con `costs.view`; sin ese permiso enviarlo responde 403.

## Permisos

Una ruta protegida con `@RequirePermission` responde **403 "No tienes permiso para hacer esto"** si el rol de la persona en el negocio activo no tiene el permiso. La tabla de qué rol tiene cada permiso está en [ROLES.md](../ROLES.md).

## Confirmar el correo

Al registrarse llega un correo con un enlace a `<FRONTEND_URL>/verificar?token=…` (vale 48 horas). La cuenta puede usarse sin confirmar; `emailVerified` indica si ya lo hizo (viene en `user` de la sesión y en `GET /api/auth/me`).

| Ruta | Qué hace |
|---|---|
| `POST /api/auth/verify-email` `{ token }` | Confirma el correo. 204; 400 si el enlace no es válido, venció, ya se usó o el correo de la cuenta cambió. Sin sesión. |
| `POST /api/auth/resend-verification` | Con sesión. 202 `{ sent }`; `sent: false` si ya está verificada o se envió hace menos de un minuto. Pedir otro anula el anterior. |

## Recuperar la contraseña

Dos pasos, los dos públicos (sin sesión):

| Ruta | Qué hace |
|---|---|
| `POST /api/auth/forgot-password` `{ email }` | Envía un correo con un enlace a `<FRONTEND_URL>/restablecer?token=…`. **Siempre responde 202** con el mismo mensaje, exista o no la cuenta, y sin esperar al envío: ni el texto ni el tiempo revelan qué correos están registrados. |
| `POST /api/auth/reset-password` `{ token, password }` | Cambia la contraseña (8 a 128 caracteres). 204 si salió bien; 400 si el enlace no es válido, venció o ya se usó. |

El enlace vale **60 minutos** y se gasta al usarlo. Pedir otro anula el anterior, y si ya se pidió uno hace menos de un minuto no se manda otro. Al restablecer se **cierran todas las sesiones** de la cuenta y llega un aviso de que la contraseña cambió. En la base de datos solo se guarda la huella SHA-256 del token. Sin `SMTP_HOST` el correo no se envía: se escribe en el log del servidor (con el enlace, salvo en producción).

## Límite de intentos

Pasado el límite, la API responde **429** "Demasiados intentos. Espera unos minutos antes de volver a intentarlo." con el encabezado `Retry-After` (segundos de espera). Los contadores son por IP, en memoria de cada instancia.

| Qué se limita | Por defecto | Cuenta por |
|---|---|---|
| Inicio de sesión de un mismo correo | 5 cada 5 minutos | IP **y** correo (mayúsculas y espacios no cuentan) |
| Inicio de sesión desde una IP, con cualquier correo | 20 cada 5 minutos | IP |
| Pedir un enlace de restablecimiento para un mismo correo | 3 cada hora | IP **y** correo |
| Cuentas nuevas | 5 cada hora | IP |
| Toda la API | 120 por minuto | IP |

`GET /api/health` no gasta el límite general, para no estorbar a los monitores. Contar el correo junto con la IP evita que alguien bloquee la cuenta de otra persona desde su propia conexión. Las cantidades se ajustan con `RATE_LIMIT_GENERAL`, `RATE_LIMIT_LOGIN`, `RATE_LIMIT_LOGIN_IP`, `RATE_LIMIT_REGISTER` y `RATE_LIMIT_FORGOT`; detrás de un proxy hay que indicar `TRUST_PROXY` para leer la IP real.

## CORS

Solo se aceptan los orígenes de la variable `FRONTEND_URL` (varios, separados por comas). Por defecto `http://localhost:4200`. Los encabezados permitidos son `Content-Type`, `Authorization` y `X-Business-Id`.

## Errores

Todos los errores tienen la misma forma. Un error inesperado responde 500 sin detalles internos; el detalle queda en el log del servidor.

```json
{ "statusCode": 404, "message": "Cannot GET /api/no-existe", "path": "/api/no-existe", "timestamp": "2026-12-16T12:00:00.000Z" }
```
