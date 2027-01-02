# Avance

## Semana 1, día 1 (15 dic)

- Monorepo con Angular 21 y NestJS 11, PostgreSQL 17 en Docker.
- Entidades `User`, `Business`, `BusinessMembership` y migración inicial.
- Probado: `GET /api/health` responde con la base arriba.

## Semana 1, día 2 (16 dic)

- Documentación: plan, requisitos, arquitectura, base de datos, API, decisiones y desarrollo local.
- Corregido: el índice de membresías estaba sobre `role` en vez de `business_id` (migración nueva).
- Corregido: la prueba e2e de la plantilla fallaba; ahora prueba el health check.
- Probado: e2e del backend (1/1), pruebas del frontend (2/2) y build del frontend.

## Semana 1, día 3 (adelantado)

- La API no arranca si falta o está mal una variable de entorno (3 pruebas unitarias).
- Errores con formato único y sin detalles internos (2 pruebas unitarias y 1 e2e).

## Semana 1, día 4

- Angular Material 21 con la paleta de Vendix, temas claro y oscuro y estilo liquid glass.
- Portada propia en lugar de la bienvenida de Angular.
- Probado: 4 pruebas del frontend, build y revisión visual de ambos temas.

## Semana 1, día 5

- Layout principal con vidrio líquido: menú lateral, barra superior y panel móvil.
- Rutas con carga diferida para inicio, inventario y ventas, con título por página.
- Accesibilidad de teclado: enlace para saltar al contenido, foco visible y cierre con Escape.
- Probado: 21 pruebas del frontend, build, y revisión visual en escritorio y móvil.

## Ajuste del día 5

- Tema oscuro rehecho en negros y grises neutros; el azul queda para el elemento activo, el logo y los acentos.
- Hover y selección del menú con colores propios de cada tema.
- Probado: pruebas del frontend, build y revisión visual de ambos temas.

## Semana 1, día 6

- Componentes compartidos: tarjeta, cifra clave, etiqueta de estado, estado vacío, indicador de carga, marcador animado, encabezado de página y avisos.
- Pipe `cop` para pesos colombianos.
- Ruta `/guia` con todos los componentes.
- Probado: 38 pruebas del frontend, build y revisión visual de ambos temas. Los avisos se probaron por código; falta verlos en pantalla.

## Semana 1, día 7

- El frontend consulta la API: cliente HTTP, errores traducidos a mensajes claros y tarjeta "Estado del sistema" en Inicio.
- Backend: CORS configurable, linter limpio y formato aplicado.
- Atajos en la raíz (`npm run api`, `web`, `test`, `build`).
- Probado de punta a punta: con la API arriba dice Conectado; con la API apagada muestra el error y permite reintentar.
- Pruebas: backend 8 unitarias y 2 e2e; frontend 48. Linter y build sin errores.

## Fase 1 cerrada

Infraestructura funcionando: monorepo, Docker con PostgreSQL, migraciones, API con validación y errores comunes, frontend con tema, layout, componentes y conexión a la API.

## Semana 1, ajuste visual (21 dic)

- Módulos de muestra con datos simulados: punto de venta, compras, clientes, gastos, reportes, catálogo, usuarios, planes, configuración y acceso.
- Encabezado con buscador general, notificaciones y cuenta; menú lateral con indicador deslizante.
- Diseño revisado en escritorio, tableta y teléfono (tamaños simulados).
- Probado: 52 pruebas del frontend y build.

## Semana 2, día 1

- Registro, inicio de sesión con token y consulta de la cuenta (`/api/auth`).
- Contraseñas cifradas con `scrypt`; la clave de firma es obligatoria para arrancar.
- Índices únicos parciales: un correo o `slug` borrado se puede volver a usar (migración nueva).
- Probado: 17 pruebas unitarias y 7 e2e del backend; la migración aplica y se revierte.

## Semana 2, ajuste visual y simulación (21 dic)

- Tipografía Inter en toda la interfaz; iconos de línea para la ropa en lugar de emojis.
- Tablas sin scroll: las filas se ajustan a la altura disponible y el resto se pagina.
- Ventanas emergentes propias (sin scroll, adaptadas a pantallas grandes y pequeñas) para todos los botones de los módulos.
- Negocio simulado en memoria con persistencia en el navegador: vender descuenta stock, comprar lo repone, fiar deja deuda; se puede anular una venta y registrar abonos. Botón para restablecer los datos de ejemplo.
- Punto de venta rediseñado: tarjetas compactas que se ajustan a la pantalla, buscador y filtros por categoría.
- Avisos propios con cristal, línea que se agota y salida suave.
- Buscador general conectado a los datos vivos.
- Tabla de roles y permisos en `docs/ROLES.md`.
- Probado: 60 pruebas del frontend, build y recorrido de todas las pantallas en cinco tamaños y dos temas, sin scroll ni errores de consola.

## Semana 2, día 2

- Crear negocios (`POST /api/businesses`): quien lo crea queda como OWNER, en una sola transacción con el negocio.
- La dirección de la tienda (`slug`) se genera desde el nombre si no se envía; moneda y zona horaria son opcionales y se validan.
- Listar los negocios de la sesión (`GET /api/businesses`) con el rol de la persona; cada una ve solo los suyos.
- Probado: 30 pruebas unitarias y 14 e2e del backend; lint y build limpios. No hay migración: las tablas ya existían.

## Compras sin proveedor fijo (panel simulado)

- El proveedor es opcional y de texto libre: quien compra en la plaza o a un vecino registra la compra como "Compra sin proveedor".
- Una compra tiene estado (por confirmar, en camino, recibida, anulada); solo al recibirla sube el stock y se guarda el último costo.
- Productos nuevos desde la misma compra: se crean con precio sugerido (costo + 30 %) y aparecen en la caja.
- Cuentas por pagar: pagos parciales al proveedor, saldo visible y aviso si se vende por debajo del costo.
- Anular una compra devuelve el stock; si parte ya se vendió, no deja y lo explica.
- Los formularios ahora tienen id propio (con dos en una pantalla, el botón de enviar disparaba el otro), validan cantidades y valores en cero, y esconden los datos opcionales tras "Más datos" para no hacer scroll en el celular.

## Semana 2, día 3

- El negocio activo se elige con el encabezado `X-Business-Id`; `BusinessContextGuard` comprueba que la sesión pertenezca a él y deja el rol de esa membresía.
- Un negocio ajeno, inexistente o desactivado responde el mismo 404, y quitar la membresía corta el acceso al instante.
- `GET /api/businesses/current` devuelve el negocio activo con el rol de quien pregunta; CORS permite el nuevo encabezado.
- Base para la fase 3: `TenantEntity` y `TenantRepository` obligan a filtrar por `business_id` en lecturas, altas y borrados, y no dejan actualizar el registro de otro negocio.
- Probado: 42 pruebas unitarias y 22 e2e del backend (8 nuevas de aislamiento); lint y build limpios. No hay migración.

## Semana 2, día 4

- Los permisos salen de la tabla de [ROLES.md](ROLES.md): cada rol incluye los del inferior, y `canAssignRole` aplica las reglas del OWNER único y de no dar un rol superior.
- `@RequirePermission(...)` protege una ruta con sesión, negocio activo y permiso; ante la duda responde 403.
- `GET /api/businesses/current` devuelve los permisos del rol; `PATCH` cambia nombre, moneda o zona horaria (OWNER y ADMIN) y `DELETE` elimina el negocio con su nombre como confirmación (solo OWNER).
- Probado: 57 pruebas unitarias y 29 e2e del backend (7 nuevas de roles, con las cuatro personas); lint y build limpios. No hay migración.

## Semana 2, día 5

- Sesión con dos tokens: acceso de 15 minutos y renovación de 30 días, que se guarda solo como huella SHA-256, rota en cada uso y, si reaparece uno ya usado, cierra toda la sesión (con 10 segundos de margen para doble clic).
- `POST /api/auth/refresh`, `/logout` (este dispositivo) y `/logout-all`; el inicio de sesión entrega `refreshToken`. Nueva tabla `refresh_tokens` con su migración (probada también al revertir).
- Límite de intentos: inicio de sesión por IP y correo, por IP, registro por IP y un límite general; responde 429 con `Retry-After`. `/api/health` no lo gasta y `TRUST_PROXY` permite leer la IP real tras un proxy.
- Probado: 65 pruebas unitarias y 44 e2e del backend (15 nuevas: 10 de sesiones y 5 de límites); lint y build limpios.

## Semana 2, día 6

- Pantalla de acceso conectada a la API: iniciar sesión, crear cuenta (registra e inicia sesión), crear el primer negocio y elegir entre varios. Validación en el formulario, mensajes de la API y estado de «Un momento…» mientras responde.
- El panel exige sesión o modo demostración; al recargar recupera el negocio activo. Con cuenta, el rol y los permisos vienen de `/businesses/current` y el selector de prueba desaparece. El menú de la cuenta muestra a la persona y el negocio, cambia de negocio y cierra sesión.
- Probado: 135 pruebas del frontend (32 nuevas) y recorrido real en el navegador contra la API: registro, negocio, recarga, cierre de sesión, clave incorrecta e inicio de sesión; sin scroll en 360×640.

## Semana 2, día 7

- Equipo del negocio en la API: `GET/POST /api/businesses/current/members` y `PATCH/DELETE .../:id`, con las reglas de `canAssignRole` (dueño intocable, sin cambiar el propio rol, sin tocar a quien tiene tu rango o más). Quitar a alguien le corta el acceso en su siguiente petición.
- Pantalla de Usuarios conectada: lista paginada, agregar por correo con su rol, cambiar de rol y quitar con confirmación; los botones solo aparecen donde el rol lo permite. En modo demostración sigue con datos de ejemplo.
- Probado: 65 unitarias y 61 e2e del backend (15 nuevas del equipo), 145 del frontend; recorrido real en el navegador (agregar con error de cuenta inexistente, agregar, cambiar de rol, quitar, móvil 390×800); lint y build limpios. No hay migración.
- **Cierre de la Fase 2 de la Semana 2–3:** registro, sesión con renovación, límite de intentos, negocios, roles y equipo funcionan de punta a punta.

## Semana 3, día 1

- Servicio de correo (`MailService`): SMTP con `nodemailer` si hay `SMTP_HOST`; sin él, el correo se escribe en el log para poder desarrollar. Un fallo del servidor de correo nunca rompe la acción ni se muestra a la persona.
- Recuperación de contraseña: `POST /api/auth/forgot-password` y `/reset-password`. Enlace de 60 minutos y un solo uso, que guarda solo su huella; restablecer cierra todas las sesiones y avisa por correo. Nueva tabla `password_reset_tokens` con su migración (probada al revertir). Límite de 3 pedidos por hora por correo e IP.
- Frontend: «¿Olvidaste tu contraseña?» en el acceso (con confirmación animada) y la pantalla `/restablecer` con medidor de seguridad. El enlace se quita de la dirección al abrirlo.
- Probado: 75 unitarias y 71 e2e del backend (10 nuevas de recuperación y una de límite), 156 del frontend; recorrido real en el navegador: pedir el enlace, abrirlo, contraseñas distintas, cambiarla, entrar con la nueva (la vieja ya no sirve) y reutilizar el enlace (se rechaza); sin scroll en 360×640.

## Semana 3, día 2

- Confirmación del correo: enlace de 48 horas al registrarse, `POST /auth/verify-email` y `/resend-verification`; `emailVerified` en la sesión. Aviso animado y ocultable en el panel con botón de reenviar, y pantalla `/verificar`. No bloquea el uso de la cuenta.
- Invitaciones por correo: agregar a alguien sin cuenta le envía una invitación de 7 días (202); el equipo muestra las pendientes y permite cancelarlas. Pantalla `/invitacion` con negocio, rol y quién invitó; si no hay sesión sigue en el acceso con el correo ya escrito y la acepta al entrar; si hay otra cuenta abierta ofrece cambiar de cuenta.
- Dos tablas nuevas con sus migraciones (probadas al revertir): `email_verification_tokens` y `business_invitations`.
- Probado: 91 e2e y 76 unitarias del backend, 180 del frontend; recorrido real en el navegador: el dueño invita, la invitada abre el enlace, crea su cuenta, entra como Empleado con el correo ya confirmado, y reutilizar el enlace se rechaza.

## Semana 4, día 1

- Catálogo en la API: categorías (`/api/categories`: listar con cuántos productos tiene cada una, crear, renombrar y borrar) y productos (`/api/products`: listado paginado con búsqueda por nombre y filtros por categoría y estado, ver, crear, editar y borrar).
- Todo va por `TenantRepository`: un id de otro negocio responde 404, y no se puede colgar un producto de una categoría ajena. Ver el catálogo pide `inventory.view` (todos los roles); cambiarlo, `inventory.manage`.
- El costo solo se ve y se cambia con `costs.view`: el empleado ve el precio pero no el costo, y intentar fijarlo responde 403.
- Dos tablas nuevas, `categories` y `products`, con sus migraciones (probadas al aplicar, revertir y volver a aplicar). Swagger documenta las rutas y sus errores.
- Probado: 90 unitarias y 114 e2e del backend (23 nuevas: permisos por rol, nombres repetidos, validaciones, paginación y aislamiento entre dos negocios); lint y build limpios. Sin cambios en el frontend todavía.

## Semana 4, día 2

- Entidad y migraciones nuevas para `product_variants`, incluidos índices parciales por negocio y variante `Único` para productos existentes. Ninguna migración ya publicada se modificó.
- API de variantes: crear, editar, borrar sin permitir eliminar la última, listar y buscar por SKU/código; SKU normalizado y costos sujetos a `costs.view`. Cada producto nuevo crea `Único` junto con el producto en una transacción; listados y detalle incluyen precios efectivos y costos visibles solo con permiso.
- Se añadieron pruebas unitarias, pruebas e2e de operaciones y aislamiento entre negocios, y cobertura Swagger.
- Migraciones aplicadas, revertidas en orden y reaplicadas. El relleno creó variantes para los 38 productos previos; la consulta confirmó que no quedó ningún producto sin variante.
- Probado: 103 unitarias en 19 suites, 125 e2e en 17 suites, lint de `src` y `test` (excluyendo migraciones), `tsc --noEmit` y build del backend, todo en verde.
- Día 2 cerrado. Los 11 commits de implementación tienen únicamente la autoría de la persona propietaria del repositorio.

## Semana 4, día 3

- Libro de movimientos inmutables con migración, índice por negocio/variante/fecha y restricciones de base de datos para signos, cantidad no nula y motivo de ajuste.
- Servicio transaccional: bloquea producto y variante, calcula el saldo desde los movimientos y rechaza con 409 cualquier salida que lo deje negativo. Entradas iniciales de productos y variantes se registran en la misma transacción de creación.
- `stock` se calcula como suma de movimientos para variantes, productos, listados y endpoint paginado de existencias; el total de existencias de una página usa una agregación agrupada, no una consulta por variante.
- API de registro, historial paginado y existencias; costo unitario solo con `costs.view`, historial con nombre del producto, variante y persona que lo registró. Se añadieron pruebas de signos, validación, movimientos, concurrencia, permisos, Swagger y aislamiento entre dos negocios.
- Probado: 122 pruebas unitarias en 23 suites y 134 e2e en 19 suites; lint de `src` y `test` (excluyendo migraciones), `tsc --noEmit` y build del backend, todo en verde. La migración aplicó, revirtió y reaplicó correctamente.
- Día 3 cerrado en 12 commits de implementación, todos con autoría exclusiva de la persona propietaria del repositorio.

## Pendiente para la Fase 2

- Despliegue y backups (Fase 7).
