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

Estado: tabla decidida; el backend la aplicará con un guard de roles cuando existan los módulos de negocio (Semana 2 en adelante).
