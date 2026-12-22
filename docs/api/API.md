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

## CORS

Solo se aceptan los orígenes de la variable `FRONTEND_URL` (varios, separados por comas). Por defecto `http://localhost:4200`.

## Errores

Todos los errores tienen la misma forma. Un error inesperado responde 500 sin detalles internos; el detalle queda en el log del servidor.

```json
{ "statusCode": 404, "message": "Cannot GET /api/no-existe", "path": "/api/no-existe", "timestamp": "2026-12-16T12:00:00.000Z" }
```
