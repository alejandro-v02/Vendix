# Decisiones técnicas

| # | Decisión | Motivo |
|---|---|---|
| 1 | Monolito modular en un monorepo | Un solo desarrollador; los microservicios no aportan todavía |
| 2 | Angular 21 y NestJS 11 | Stack definido para el proyecto |
| 3 | `@nestjs/swagger@11`, `@nestjs/typeorm@11`, `@nestjs/config@4` | Las versiones más nuevas de Swagger exigen Nest 12 |
| 4 | UUID como clave primaria | No revela volúmenes ni es adivinable |
| 5 | Base compartida con `business_id` | Más simple y barata que una base por negocio |
| 6 | `synchronize: false` | El esquema solo cambia con migraciones revisables |
| 7 | Fechas en UTC y dinero en `numeric` | Evita errores de zona horaria y de precisión |
| 8 | Azul `#2F6BFF`, tipografía Inter (títulos, cifras y texto), estilo liquid glass | Identidad visual aprobada |
| 9 | Colores con `light-dark()` y `color-scheme` | Un solo juego de tokens sirve a Material y a los estilos propios |
| 10 | El tema inicial sigue al sistema y se recuerda la elección | Respeta la preferencia de cada persona |
| 11 | Un `TitleStrategy` propio publica el título de la ruta | La pestaña del navegador y la barra superior usan una sola fuente |
| 12 | "Saltar al contenido" mueve el foco con código, no con `href="#..."` | Un ancla real chocaría con el router por la etiqueta `<base href>` |
| 13 | El menú móvil es un panel que se cierra con Escape, al tocar fuera o al navegar | Teclado y táctil funcionan igual |
| 14 | Tema oscuro neutro (negros y grises) con el azul solo como acento | El azul dominante cansaba; se busca un aspecto sobrio como el de Apple Music |
| 15 | El tema claro conserva el fondo blanco azulado | Se aprobó tal como está |
| 16 | Los importes se muestran con un pipe `cop` sin decimales | Los pesos colombianos no usan centavos en el día a día; el dato sigue guardado con 2 decimales |
| 17 | Las etiquetas de estado siempre incluyen texto | El color solo no basta para personas con daltonismo |
| 18 | Proxy de desarrollo y CORS por variable de entorno | Sin CORS en desarrollo; en producción solo los dominios autorizados, nunca `*` |
| 19 | Las migraciones generadas no pasan por el linter | Son historial: reformatearlas no aporta y ensucia el diff |
| 20 | `email` y `slug` usan índices únicos parciales (`deleted_at IS NULL`) | Lo borrado lógicamente se puede volver a usar |
| 21 | Contraseñas con `scrypt` de Node (N=2^15, r=8, p=3) | Recomendado por OWASP y sin dependencias nativas; los parámetros se guardan con el hash |
| 22 | Sesión con JWT firmado (desde la decisión 35 dura 15 minutos y se renueva) | API sin estado; sin consultar la base de datos en cada petición |
| 23 | El token solo lleva el id del usuario | Los roles dependen del negocio y se consultan en cada petición |
| 24 | Crear un negocio guarda el negocio y la membresía OWNER en una sola transacción | No puede existir un negocio sin dueño |
| 25 | El `slug` se genera desde el nombre y, si está tomado, se agrega un número; uno elegido y ocupado da 409 | Quien no elige dirección no se frena, y quien la elige sabe exactamente qué obtuvo |
| 26 | El índice único decide cuando dos personas piden la misma dirección a la vez | Revisar antes de guardar no basta con peticiones simultáneas; el choque se resuelve con la siguiente dirección |
| 27 | El negocio activo se indica en cada petición con `X-Business-Id` y se valida contra las membresías | El token no lleva negocio ni rol: una persona puede tener varios negocios y quitarle el acceso debe valer al instante |
| 28 | Un negocio ajeno, inexistente o desactivado responde el mismo 404 | Probar identificadores no permite descubrir qué negocios existen |
| 29 | Los recursos comerciales extienden `TenantEntity` y se consultan con `TenantRepository` | El filtro por `business_id` no depende de que cada consulta se acuerde de ponerlo; un id de otro negocio simplemente no existe |
| 30 | Los permisos son una tabla en código (rol → lista de permisos), no una tabla de base de datos | Los roles son cuatro y fijos; cambiarlos exige revisión y pruebas, no un formulario |
| 31 | Cada rol incluye los permisos del inferior | La tabla no se contradice y agregar un permiso a un rol lo da a los de arriba |
| 32 | Ante la duda se niega: sin negocio activo o sin permiso declarado, 403 | Olvidar una anotación no debe dejar una ruta abierta |
| 33 | La dirección de la tienda no se edita | Un cambio rompe enlaces, códigos QR y buscadores |
| 34 | Eliminar un negocio exige escribir su nombre exacto | Es irreversible para quien lo usa; el nombre evita el clic por descuido |
| 35 | Token de acceso de 15 minutos y token de renovación opaco de 30 días | Un token de acceso robado dura poco; la persona no tiene que iniciar sesión cada 15 minutos |
| 36 | Del token de renovación solo se guarda su huella SHA-256 | Quien lea la base de datos no puede usar los tokens (son aleatorios de 256 bits, no hace falta un hash lento) |
| 37 | El token de renovación rota en cada uso y su reutilización cierra toda la familia | Un token robado se delata solo: el primero que lo use después del otro deja al otro fuera, y se cierra la sesión entera |
| 38 | Margen de 10 segundos para un token recién usado | Dos pestañas o un doble clic renovando a la vez no deben cerrar una sesión legítima |
| 39 | Los tokens viajan en el cuerpo de la petición (no en cookies) | El frontend es una SPA en otro dominio; las cookies exigirían CSRF y SameSite a medida. Se revisa si hace falta endurecer el almacenamiento en el navegador |
| 40 | Cerrar sesión responde 204 aunque el token no exista | No revela qué tokens existen y se puede reintentar sin miedo |
| 41 | El límite de inicio de sesión cuenta por IP y correo, y hay otro solo por IP | Bloquear solo por correo dejaría a cualquiera bloquear la cuenta ajena; solo por IP no frenaría a quien repite una cuenta desde varias |
| 42 | Los contadores del límite viven en memoria | Una sola instancia por ahora; con varias hará falta un almacén compartido (Redis) |
| 43 | Una sola pantalla de acceso con pestañas, y el negocio se elige o se crea justo después | Quien se registra no tiene negocio; sin ese paso quedaría dentro de un panel que la API rechaza |
| 44 | El modo demostración se conserva, aparte de la sesión real | Se puede recorrer el panel con datos de ejemplo mientras los módulos comerciales no tienen API; el rol de prueba solo existe ahí |
| 45 | Con cuenta, el rol sale de la API y no del navegador | El selector de rol es solo para probar; los permisos reales los decide siempre el backend |
| 46 | Al equipo solo se agrega a quien ya tiene cuenta, por ahora | Las invitaciones por correo necesitan enviar correos (verificación y recuperación, pendientes en esta fase). Quien gestiona el equipo puede saber si un correo tiene cuenta: se acepta mientras solo lo pueda ver un ADMIN u OWNER |
| 47 | Quitar a alguien borra su membresía de verdad | La fila no guarda nada más; con borrado lógico el índice único impediría volver a agregarla |
| 48 | Nadie cambia su propio rol ni se quita a sí mismo | Evita que un ADMIN se degrade por error y deje al negocio sin nadie que gestione el equipo |
| 49 | Pedir restablecer la contraseña responde siempre 202 y no espera al correo | Ni el mensaje ni el tiempo deben revelar qué correos tienen cuenta |
| 50 | El enlace vale 60 minutos, se gasta al usarse y pedir otro anula el anterior; entre pedidos pasa un minuto | Poca ventana para abusar de un correo filtrado y no se llena el buzón ajeno |
| 51 | Restablecer la contraseña cierra todas las sesiones y avisa por correo | Si alguien más tenía la sesión abierta, queda fuera; y quien no lo hizo se entera |
| 52 | Sin servidor SMTP el correo se escribe en el log (con el enlace, salvo en producción) | Se puede desarrollar y probar sin cuenta de correo; en producción nunca se registra un enlace usable |
| 53 | El tope de estilos por componente sube de 8 a 12 kB | La pantalla de acceso y la de restablecer comparten una hoja de 9 kB con sus animaciones; partirla duplicaría reglas |
| 54 | Confirmar el correo no bloquea el uso de la cuenta, solo se avisa | No se pierde a quien aún no abrió su buzón; el aviso se puede ocultar y la confirmación sirve sobre todo para que la recuperación de contraseña llegue a un correo suyo |
| 55 | El enlace de confirmación guarda el correo al que se envió | Si el correo de la cuenta cambia, el enlace viejo ya no confirma el nuevo |
| 56 | Invitar a un correo sin cuenta crea una invitación en vez de fallar | Es lo que se espera de un equipo; el token por correo prueba que la persona controla ese buzón |
| 57 | Aceptar una invitación exige la cuenta del mismo correo, y confirma ese correo | Un enlace reenviado a otra persona no le da acceso; abrirlo desde el buzón invitado ya prueba que es suyo |
| 58 | El nombre de una categoría es único por negocio sin distinguir mayúsculas | «Bebidas» y «bebidas» son la misma para quien vende; el índice único cubre el caso exacto y el servicio, el de mayúsculas |
| 59 | Borrar una categoría deja sus productos sin categoría | Perder el catálogo por ordenar mal sería peor que tener productos sin clasificar; el borrado es lógico, así que el nombre se puede reutilizar |
| 60 | El costo de un producto solo se ve y se cambia con `costs.view` | El empleado necesita el precio para cobrar, no el margen; se responde 403 al intentar fijarlo en vez de ignorarlo en silencio |
| 61 | El listado de productos se pagina, busca y filtra en el servidor (máximo 50 por página) | La tabla del panel no hace scroll y un negocio puede tener miles de productos: no se manda todo al navegador |
| 62 | Una categoría de otro negocio responde 400 al crear o editar un producto | El catálogo de un negocio nunca debe quedar enlazado a datos de otro, ni siquiera por error del cliente |
| 63 | Todo producto tiene una variante; si no se envían variantes se crea `Único` en la misma transacción | Inventario y ventas deben apuntar siempre a una presentación vendible; productos existentes reciben esa variante mediante una migración de relleno |
| 64 | SKU y código de barras son únicos por negocio entre variantes no borradas; el SKU se normaliza en mayúsculas y sin espacios | Evita códigos duplicados en el mismo catálogo, permite reutilizarlos después del borrado y mantiene iguales `abc 1` y `ABC1` |
| 65 | Precio y costo de variante son opcionales y heredan los del producto; el costo efectivo requiere `costs.view` | Permite precios por talla o color sin duplicar valores y mantiene la información de costos restringida |
| 66 | El stock es la suma de movimientos inmutables, no una columna editable | Toda entrada o salida queda auditable y el stock no puede desincronizarse de sus operaciones |
| 67 | Los movimientos almacenan cantidad con signo: entradas positivas, ventas negativas y ajustes en ambos sentidos | Un solo campo entero representa cada cambio de stock; las reglas por tipo y restricciones de base de datos evitan signos inválidos |
| 68 | Una salida bloquea el producto y la variante dentro de una transacción antes de comprobar el saldo | Dos peticiones concurrentes no pueden descontar dos veces la última unidad; el mismo bloqueo ordena el registro frente al borrado lógico de variantes |
