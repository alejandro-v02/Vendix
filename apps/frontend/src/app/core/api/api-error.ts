import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

/** Error de la API ya traducido a un mensaje que una persona puede leer. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details: string[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function toApiError(error: HttpErrorResponse): ApiError {
  if (error.status === 0) {
    return new ApiError(0, 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
  }
  if (error.status >= 500) {
    return new ApiError(error.status, 'Algo salió mal de nuestro lado. Inténtalo de nuevo en un momento.');
  }
  const body = (error.error ?? {}) as { message?: string | string[] };
  const messages = Array.isArray(body.message) ? body.message : body.message ? [body.message] : [];
  return new ApiError(error.status, messages[0] ?? 'No pudimos completar la acción.', messages);
}

/** Convierte cualquier fallo HTTP en un `ApiError`, para que las pantallas no tengan que interpretarlo. */
export const apiErrorInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(
    catchError((error: unknown) =>
      throwError(() => (error instanceof HttpErrorResponse ? toApiError(error) : error)),
    ),
  );
