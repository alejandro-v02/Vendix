# Desarrollo local

## Requisitos

Node 24, npm 11 y Docker Desktop encendido.

## Primera vez

```bash
cp .env.example .env          # cambia DB_PASSWORD
docker compose up -d
npm install --prefix apps/backend
npm install --prefix apps/frontend
npm run migration:run --prefix apps/backend
```

## Cada día

```bash
docker compose up -d
npm run start:dev --prefix apps/backend   # http://localhost:3000/api/docs
npm start --prefix apps/frontend          # http://localhost:4200
```

## Pruebas

```bash
npm run test:e2e --prefix apps/backend    # necesita PostgreSQL arriba
npm test --prefix apps/frontend
```

## Migraciones

```bash
npm run migration:generate --prefix apps/backend -- src/database/migrations/NombreDelCambio
npm run migration:run --prefix apps/backend
npm run migration:revert --prefix apps/backend
```
