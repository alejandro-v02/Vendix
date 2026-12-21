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

## CORS

Solo se aceptan los orígenes de la variable `FRONTEND_URL` (varios, separados por comas). Por defecto `http://localhost:4200`.

## Errores

Todos los errores tienen la misma forma. Un error inesperado responde 500 sin detalles internos; el detalle queda en el log del servidor.

```json
{ "statusCode": 404, "message": "Cannot GET /api/no-existe", "path": "/api/no-existe", "timestamp": "2026-12-16T12:00:00.000Z" }
```
