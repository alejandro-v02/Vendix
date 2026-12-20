# Componentes compartidos

Viven en `apps/frontend/src/app/shared` y se ven todos juntos en la ruta `/guia`.

| Componente | Para qué sirve |
|---|---|
| `app-card` | Superficie de vidrio con título, subtítulo y acciones. `flush` quita el relleno para tablas |
| `app-stat-card` | Cifra clave (ventas, ganancia, gastos) con variación y estado de carga |
| `app-status-pill` | Etiqueta de estado con tono `good`, `warn`, `bad` o neutro. Siempre lleva texto |
| `app-empty-state` | Qué falta, por qué importa y la acción para resolverlo |
| `app-loading` | Indicador de carga que los lectores de pantalla anuncian |
| `app-skeleton` | Marcador animado mientras llegan los datos. Se detiene con `prefers-reduced-motion` |
| `app-page-header` | Descripción de la página con las acciones principales |
| `app-icon` | Íconos de trazo, por nombre |
| `cop` (pipe) | Pesos colombianos: `1284500 \| cop` da `$ 1.284.500`. Acepta los textos numéricos de la API |
| `ToastService` | Avisos de éxito, error e información |

## Reglas de uso

- Una página que carga datos muestra `app-skeleton` o `app-stat-card [loading]`, nunca una pantalla en blanco.
- Una lista sin datos muestra `app-empty-state` con una acción.
- El color no es la única señal de un estado: la etiqueta siempre dice qué pasa.
- Los errores duran más en pantalla que los éxitos porque suelen pedir una acción.
