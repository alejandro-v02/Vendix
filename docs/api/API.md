# API

Base: `/api`. Documentación interactiva (Swagger): `/api/docs`.

## GET /api/health

Comprueba que la API y la base de datos responden.

```json
{ "status": "ok", "database": "up", "time": "2026-12-16T12:00:00.000Z" }
```

Todavía no hay otros endpoints. La autenticación llega en la fase 2.

## CORS

Solo se aceptan los orígenes de la variable `FRONTEND_URL` (varios, separados por comas). Por defecto `http://localhost:4200`.

## Errores

Todos los errores tienen la misma forma. Un error inesperado responde 500 sin detalles internos; el detalle queda en el log del servidor.

```json
{ "statusCode": 404, "message": "Cannot GET /api/no-existe", "path": "/api/no-existe", "timestamp": "2026-12-16T12:00:00.000Z" }
```
