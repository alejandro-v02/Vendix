import { HttpErrorResponse, HttpEvent, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { API_URL } from '../config/api-url';
import { AuthApi, PUBLIC_REQUEST, SessionExpiredError } from './auth.api';
import { SessionStore } from './session.store';

/**
 * Para las peticiones a la API: agrega el token de acceso y el negocio activo. Si la API responde
 * 401 renueva la sesión (una sola vez aunque fallen varias a la vez) y repite la petición una vez.
 * Si la renovación es rechazada, cierra la sesión local y manda a iniciar sesión.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const apiUrl = inject(API_URL);
  const isApi = request.url === apiUrl || request.url.startsWith(`${apiUrl}/`);
  if (!isApi || request.context.get(PUBLIC_REQUEST)) return next(request);

  const session = inject(SessionStore);
  const auth = inject(AuthApi);
  const router = inject(Router);

  const send = (token: string | null) => {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const business = session.businessId();
    if (business) headers['X-Business-Id'] = business;
    return next(Object.keys(headers).length ? request.clone({ setHeaders: headers }) : request);
  };

  /** Renueva y repite la petición. Un corte de red no cierra la sesión: solo un rechazo explícito. */
  const renewAndSend = (): Observable<HttpEvent<unknown>> =>
    auth.renew().pipe(
      switchMap((token) => send(token)),
      catchError((error: unknown) => {
        if (error instanceof SessionExpiredError) {
          session.clear();
          void router.navigateByUrl('/acceso');
        }
        return throwError(() => error);
      }),
    );

  // Tras recargar la página hay sesión guardada pero ningún token de acceso: se renueva antes de pedir.
  if (!session.accessToken() && session.refreshToken()) return renewAndSend();

  return send(session.accessToken()).pipe(
    catchError((error: unknown) =>
      error instanceof HttpErrorResponse && error.status === 401 && session.refreshToken()
        ? renewAndSend()
        : throwError(() => error),
    ),
  );
};
