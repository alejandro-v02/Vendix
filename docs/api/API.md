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
{ "accessToken": "jwt", "user": { "id": "uuid", "email": "ana@ejemplo.com", "fullName": "Ana Gómez" } }
```

Un correo inexistente y una contraseña incorrecta responden el mismo 401.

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

## Permisos

Una ruta protegida con `@RequirePermission` responde **403 "No tienes permiso para hacer esto"** si el rol de la persona en el negocio activo no tiene el permiso. La tabla de qué rol tiene cada permiso está en [ROLES.md](../ROLES.md).

## CORS

Solo se aceptan los orígenes de la variable `FRONTEND_URL` (varios, separados por comas). Por defecto `http://localhost:4200`. Los encabezados permitidos son `Content-Type`, `Authorization` y `X-Business-Id`.

## Errores

Todos los errores tienen la misma forma. Un error inesperado responde 500 sin detalles internos; el detalle queda en el log del servidor.

```json
{ "statusCode": 404, "message": "Cannot GET /api/no-existe", "path": "/api/no-existe", "timestamp": "2026-12-16T12:00:00.000Z" }
```
