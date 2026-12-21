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
