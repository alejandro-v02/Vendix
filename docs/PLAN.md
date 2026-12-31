# Plan de trabajo

12 semanas, del 15 de diciembre de 2026 al 8 de marzo de 2027.

| Semana | Fechas | Fase | Resultado esperado |
|---|---|---|---|
| 1 | 15–21 dic | Fundación | Infraestructura funcionando |
| 2–3 | 22 dic – 4 ene | Autenticación y multiempresa | Crear negocios y acceder de forma segura |
| 4–5 | 5–18 ene | Productos e inventario | Inventario funcional |
| 6–7 | 19 ene – 1 feb | Operaciones comerciales | Ventas, compras, clientes y gastos |
| 8–9 | 2–15 feb | Analítica y catálogo | Reportes, exportaciones y tienda pública |
| 10 | 16–22 feb | Comercialización | Planes, suscripciones y panel global |
| 11–12 | 23 feb – 8 mar | Pruebas y lanzamiento | Primera versión publicada |

## Semana 1

| Día | Trabajo | Estado |
|---|---|---|
| 1 | Repositorio, Angular, NestJS, Docker, PostgreSQL y migración inicial | Hecho |
| 2 | Documentación | Hecho |
| 3 | Validación de variables de entorno, manejo de errores y pruebas | Hecho |
| 4 | Angular Material, paleta y temas claro y oscuro | Hecho |
| 5 | Layout liquid glass: menú lateral y barra superior | Hecho |
| 6 | Componentes compartidos y estados de carga y vacíos | Hecho |
| 7 | Conexión del frontend con la API y cierre de la fase | Hecho |

## Semanas 2 y 3

| Día | Trabajo | Estado |
|---|---|---|
| 1 | Registro, inicio de sesión y token | Hecho |
| 2 | Crear negocios; quien lo crea queda como OWNER | Hecho |
| 3 | Aislamiento de datos por negocio | Hecho |
| 4 | Roles y permisos | Hecho |
| 5 | Renovación de sesión y límite de intentos | Hecho |
| 6 | Acceso y registro en el frontend | Hecho |
| 7 | Gestión de usuarios del negocio y cierre | Hecho |
| 8 | Correo y recuperación de contraseña | Hecho |
| 9 | Confirmación del correo e invitaciones por correo | Hecho |

## Semanas 4 y 5

| Día | Trabajo | Estado |
|---|---|---|
| 1 | Categorías y productos en la API | Hecho |
| 2 | Variantes, SKU y código de barras únicos, costos con permiso | En verificación: falta PostgreSQL y ejecutar migraciones/e2e |
| 3 | Movimientos de inventario: el stock es la suma de movimientos | Pendiente |
| 4 | Alertas de stock bajo y búsqueda con filtros en el servidor | Pendiente |
| 5 | Inventario en el frontend con la API real | Pendiente |
| 6 | Crear y editar productos y movimientos desde el panel | Pendiente |
| 7 | Importar productos desde CSV y cierre de la fase | Pendiente |

## Reglas

- No se avanza de fase con errores pendientes.
- Una funcionalidad está terminada solo si está implementada y probada.
- El avance se registra en [PROGRESS.md](PROGRESS.md).
