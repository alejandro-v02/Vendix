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
| 22 | Sesión con JWT firmado, válido 1 día | API sin estado; la renovación y el cierre de sesión llegan más adelante en la fase 2 |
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
