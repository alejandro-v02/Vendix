# Requisitos

SaaS de gestión comercial e inventario para pequeños negocios en Colombia. Moneda principal: COP.

## Componentes

1. **Vendix Business:** panel privado de cada negocio.
2. **Vendix Store:** catálogo público (`vendix.com.co/tienda/<slug>`), de solo lectura sobre el inventario.
3. **Vendix Platform:** panel global para administradores de Vendix, separado de los negocios.

## Módulos

| Módulo | Alcance principal |
|---|---|
| Autenticación y usuarios | Registro, login, JWT con refresh, recuperación, verificación de correo, roles y permisos |
| Productos e inventario | Productos, variantes, fotos, movimientos trazables, alertas |
| Ventas | Punto de venta, descuentos, métodos de pago, devoluciones y anulaciones |
| Compras y proveedores | Registro de compras y entradas de inventario |
| Clientes | Historial, cuentas por cobrar y abonos |
| Gastos | Categorías, método de pago y filtros |
| Dashboard y reportes | Indicadores y exportación a PDF y Excel |
| Catálogo público | Búsqueda, categorías y contacto por WhatsApp |
| Suscripciones | Planes, límites y pagos verificados por webhook |

## Reglas de negocio

- Todo cambio de stock genera un movimiento de inventario con su origen.
- Una venta se confirma en una sola transacción: venta, detalle, pagos, stock y movimientos. No hay confirmaciones parciales ni duplicadas.
- Los comprobantes son internos y **no** son facturas electrónicas DIAN.
- Los reportes distinguen ventas, ingresos, costos, utilidad bruta, gastos y flujo de caja.

## Multiempresa (prioridad absoluta)

- Ningún negocio puede leer ni modificar datos de otro.
- Un usuario puede pertenecer a varios negocios mediante `BusinessMembership`.
- El backend determina el negocio autorizado desde el contexto autenticado; nunca confía solo en el `business_id` del cliente.
- Se prueban intentos de acceso cruzado.

## Planes propuestos (hipótesis sin validar)

| Plan | Precio mensual |
|---|---|
| FREE | $0 |
| STARTER | $19.900 |
| PRO | $34.900 |
| BUSINESS | $59.900 |

## Calidad y seguridad

Hash seguro de contraseñas, validación en frontend y backend, rate limiting, validación de archivos, auditoría de operaciones críticas, backups de PostgreSQL y manejo centralizado de errores.
