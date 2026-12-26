# Roles y permisos

Vendix Business es **un solo panel**: lo que cambia es lo que cada rol ve y puede hacer. El rol vive en `BusinessMembership`, así que una persona puede tener uno distinto en cada negocio. El backend es quien decide; el menú solo oculta lo que no se puede usar.

| Módulo / acción | OWNER | ADMIN | MANAGER | EMPLOYEE |
|---|:-:|:-:|:-:|:-:|
| Punto de venta: cobrar | ✅ | ✅ | ✅ | ✅ |
| Anular una venta | ✅ | ✅ | ✅ | ❌ |
| Inventario: ver existencias | ✅ | ✅ | ✅ | ✅ |
| Inventario: crear, editar, ajustar | ✅ | ✅ | ✅ | ❌ |
| Ver costos y utilidad | ✅ | ✅ | ✅ | ❌ |
| Clientes: ver y crear | ✅ | ✅ | ✅ | ✅ |
| Clientes: registrar abonos | ✅ | ✅ | ✅ | ✅ |
| Compras y proveedores | ✅ | ✅ | ✅ | ❌ |
| Gastos | ✅ | ✅ | ✅ | ❌ |
| Reportes | ✅ | ✅ | ✅ | ❌ |
| Catálogo público | ✅ | ✅ | ✅ | ❌ |
| Equipo: invitar y cambiar roles | ✅ | ✅ | ❌ | ❌ |
| Configuración del negocio | ✅ | ✅ | ❌ | ❌ |
| Plan y facturación de Vendix | ✅ | ❌ | ❌ | ❌ |
| Eliminar el negocio | ✅ | ❌ | ❌ | ❌ |

Reglas:

- Cada negocio tiene un solo OWNER: quien lo creó.
- Un ADMIN no puede cambiar ni quitar al OWNER.
- Nadie puede darle a otro un rol superior al suyo.
- **Vendix Platform** (administración global del SaaS) usa un rol aparte, `PLATFORM_ADMIN`, que no pertenece a ningún negocio.

## Cómo se aplica

- Backend: `modules/businesses/permissions.ts` convierte esta tabla en permisos (`sales.void`, `team.manage`…). Cada rol incluye los del inferior.
- Una ruta se protege con `@RequirePermission(Permission.X)`: valida la sesión, que la persona pertenezca al negocio de `X-Business-Id` y que su rol tenga el permiso; si no, 403.
- `canAssignRole` aplica las reglas de arriba al agregar, cambiar de rol y quitar personas (`/api/businesses/current/members`). Además, nadie cambia su propio rol ni se quita a sí mismo.
- `GET /api/businesses/current` devuelve los permisos del rol para que el frontend oculte lo que no se puede usar.

- Frontend: `core/access` repite la tabla para mostrar u ocultar. El menú, las rutas (`moduleGuard`, que redirige al inicio con un aviso), el buscador, las acciones rápidas de Inicio y los botones de anular ventas y crear productos dependen del rol. Mientras la sesión sea simulada, el menú de la cuenta tiene "Ver el panel como" para probar cada rol.

Estado: aplicado en el backend a la configuración y eliminación del negocio; los módulos comerciales lo usarán al crearse (fase 3).
