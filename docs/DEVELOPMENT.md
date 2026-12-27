# Desarrollo local

## Requisitos

Node 24, npm 11 y Docker Desktop encendido.

## Primera vez

```bash
cp .env.example .env          # cambia DB_PASSWORD y JWT_SECRET
npm run db:up                 # PostgreSQL en Docker
npm install --prefix apps/backend
npm install --prefix apps/frontend
npm run migrate
```

## Cada día

Una terminal por servicio:

```bash
npm run db:up
npm run api      # http://localhost:3000/api/docs
npm run web      # http://localhost:4200
```

El frontend reenvía `/api` al backend con `apps/frontend/proxy.conf.json`, así que en desarrollo no hay problemas de CORS.

## Pruebas y calidad

```bash
npm test         # backend (unitarias y e2e) y frontend
npm run lint
npm run build
```

Las pruebas e2e del backend necesitan PostgreSQL arriba.

## Migraciones

```bash
npm run migration:generate --prefix apps/backend -- src/database/migrations/NombreDelCambio
npm run migrate
npm run migration:revert --prefix apps/backend
```

## Variables de entorno

Se validan al arrancar la API. Si falta una obligatoria, la API no inicia y dice cuál es. Ver `.env.example`.

| Variable | Para qué sirve | Por defecto |
|---|---|---|
| `JWT_SECRET` | Firma los tokens de acceso (32 caracteres o más) | obligatoria |
| `JWT_EXPIRES_IN` | Duración del token de acceso (`15m`, `1h`…) | `15m` |
| `REFRESH_TOKEN_DAYS` | Días que dura una sesión sin volver a iniciar | `30` |
| `RATE_LIMIT_GENERAL`, `RATE_LIMIT_LOGIN`, `RATE_LIMIT_LOGIN_IP`, `RATE_LIMIT_REGISTER`, `RATE_LIMIT_FORGOT` | Cantidad de peticiones por ventana (ver API) | 120, 5, 20, 5, 3 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Servidor de correo. Sin `SMTP_HOST` los correos solo se escriben en el log del servidor | (sin correo), 587, según el puerto |
| `MAIL_FROM` | Remitente de los correos | `Vendix <no-responder@vendix.local>` |
| `TRUST_PROXY` | Cuántos proxies hay delante de la API (0 a 5) | `0` |

Detrás de un proxy (Railway, Cloudflare…) sin `TRUST_PROXY` todas las peticiones parecen venir de la misma IP y el límite de intentos juntaría a todos los usuarios. Las pruebas e2e suben los límites en `test/setup-env.ts`; `rate-limit.e2e-spec.ts` los baja a propósito.
