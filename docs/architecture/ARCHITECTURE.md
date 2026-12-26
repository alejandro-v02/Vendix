# Arquitectura

Monorepo con frontend y backend independientes. Un solo backend modular, sin microservicios.

```
apps/
  frontend/   Angular 21, SCSS
  backend/    NestJS 11, TypeORM
    src/
      common/     piezas compartidas
      config/     configuración
      database/   DataSource y migraciones
      modules/    un módulo por dominio
docs/
infrastructure/
docker-compose.yml   PostgreSQL 17
```

## Backend

- Módulos por dominio. Los controladores reciben y responden; la lógica de negocio vive en servicios.
- Prefijo global `/api`, documentación en `/api/docs`.
- `ValidationPipe` global: rechaza propiedades no declaradas.
- El esquema cambia solo con migraciones (`synchronize: false`).

## Frontend

Hoy existen:

- `core/theme`, `core/layout`, `core/navigation` y `core/routing` (tema, estado del panel móvil, destinos del menú y títulos de página).
- `layouts/shell`: menú lateral, barra superior y contenedor de páginas. En pantallas de menos de 900 px el menú es un panel.
- `shared/`: ícono, botón de tema y tarjeta "muy pronto".
- `features/`: inicio, inventario y ventas (por ahora solo anuncian el módulo), con carga diferida.
- `src/styles`: tokens, Material y vidrio.

Estructura objetivo:

`core/` (servicios únicos), `shared/` (componentes reutilizables), `layouts/` y `features/` (una carpeta por funcionalidad, con carga diferida).

## Conexión entre frontend y API

- En desarrollo, `ng serve` reenvía `/api` al backend (`proxy.conf.json`).
- En producción el frontend (Cloudflare Pages) y la API estarán en dominios distintos. La dirección se cambia con el token `API_URL` y el backend acepta los orígenes de `FRONTEND_URL` (CORS).
- Todo error HTTP llega a las pantallas como un `ApiError` con un mensaje legible.

## Sesión en el frontend

- `core/auth/session.store.ts`: el estado de la sesión. El token de acceso (15 minutos) vive **solo en memoria**; el de renovación y el usuario se guardan en el navegador para no pedir iniciar sesión cada vez. El negocio activo también.
- `core/auth/auth.api.ts`: iniciar sesión, registrar, renovar y cerrar sesión. Cerrar sesión borra la sesión local primero, así que funciona aunque la API no responda. Las llamadas de acceso van marcadas como públicas: no llevan token ni se reintentan.
- `core/auth/auth.interceptor.ts`: a toda petición a la API le agrega `Authorization` y `X-Business-Id`. Ante un 401 renueva la sesión y repite la petición **una** vez; si fallan varias a la vez comparten una sola renovación. Tras recargar la página, renueva antes de la primera petición. Si la API rechaza la renovación, cierra la sesión local y lleva a `/acceso`; un corte de red no cierra nada.
- Los tokens guardados en el navegador están expuestos a un ataque XSS: por eso el de acceso no se guarda y el de renovación rota en cada uso (ver decisiones 35 a 39). 

### Acceso y negocio activo

- `features/login`: una sola pantalla con `Iniciar sesión` y `Crear cuenta`, y después `crear el primer negocio` o `elegir` uno si la persona tiene varios. Las reglas (correo válido, contraseña de 8 a 128 al crear la cuenta, nombres de 2 o más caracteres) repiten las del backend para avisar antes de enviar; los errores de la API se muestran tal cual. Al registrarse inicia sesión sola.
- `core/auth/auth.guard.ts`: `authGuard` (el panel exige sesión o modo demostración), `workspaceGuard` (con cuenta, recupera el negocio activo al recargar; si falta elegirlo o la API no responde, vuelve a `/acceso`) y `guestGuard` (quien ya está dentro no vuelve a `/acceso`).
- `core/auth/workspace.ts`: lista los negocios, elige el último usado o el único que existe, trae el rol y los permisos de `GET /businesses/current` y se los pasa a `Access`. Con cuenta manda el rol real; el selector «Ver el panel como» solo existe en **modo demostración** («Probar con datos de ejemplo»), que sigue usando los datos simulados.
- El menú de la cuenta muestra a la persona y el negocio activos, permite cambiar de negocio (si tiene más de uno) y cierra la sesión.

## Multiempresa

Base de datos compartida y columna `business_id` en los recursos comerciales. El negocio activo llega en el encabezado `X-Business-Id` y `BusinessContextGuard` lo valida contra las membresías de la sesión. Los recursos comerciales extienden `TenantEntity` (columna `business_id`) y los servicios los consultan con `TenantRepository`, que fuerza el negocio en lecturas, altas y borrados.

## Infraestructura objetivo

Cloudflare Pages para el frontend; Railway o VPS para API y base de datos; almacenamiento compatible con S3. Todo por variables de entorno, para poder cambiar de proveedor.
