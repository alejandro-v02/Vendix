import { HttpClient, HttpContext, HttpContextToken, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, map, shareReplay, tap, throwError } from 'rxjs';
import { API_URL } from '../config/api-url';
import { SessionStore, SessionTokens } from './session.store';

/** Las peticiones de acceso (iniciar, renovar, salir) no llevan token ni se reintentan. */
export const PUBLIC_REQUEST = new HttpContextToken<boolean>(() => false);

/** La API rechazó renovar: la sesión terminó (venció, se cerró o se detectó un robo) y hay que iniciar de nuevo. */
export class SessionExpiredError extends Error {
  constructor() {
    super('Tu sesión venció. Inicia sesión de nuevo.');
    this.name = 'SessionExpiredError';
  }
}

const PUBLIC = () => new HttpContext().set(PUBLIC_REQUEST, true);

/** Llamadas de la API de acceso y sesión (docs/api/API.md). */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly session = inject(SessionStore);
  /** Una sola renovación a la vez: varias peticiones que fallan juntas esperan la misma. */
  private renewal: Observable<string> | null = null;

  login(email: string, password: string): Observable<SessionTokens> {
    return this.http
      .post<SessionTokens>(`${this.apiUrl}/auth/login`, { email, password }, { context: PUBLIC() })
      .pipe(tap((tokens) => this.session.set(tokens)));
  }

  register(email: string, password: string, fullName: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/auth/register`, { email, password, fullName }, { context: PUBLIC() });
  }

  /** Pide el correo con el enlace para elegir otra contraseña. Responde igual exista o no la cuenta. */
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/auth/forgot-password`, { email }, { context: PUBLIC() });
  }

  /** Cambia la contraseña con el token del enlace; la API cierra todas las sesiones. */
  resetPassword(token: string, password: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/reset-password`, { token, password }, { context: PUBLIC() });
  }

  /** Confirma el correo con el token del enlace. Funciona con o sin sesión abierta. */
  verifyEmail(token: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/verify-email`, { token }, { context: PUBLIC() }).pipe(tap(() => this.session.markEmailVerified()));
  }

  /** Reenvía el enlace de confirmación (requiere sesión). `sent` es false si no hacía falta. */
  resendVerification(): Observable<{ sent: boolean }> {
    return this.http.post<{ sent: boolean }>(`${this.apiUrl}/auth/resend-verification`, {});
  }

  /** Cambia el token de renovación por tokens nuevos y devuelve el de acceso. */
  renew(): Observable<string> {
    const refreshToken = this.session.refreshToken();
    if (!refreshToken) return throwError(() => new Error('No hay sesión que renovar'));

    this.renewal ??= this.http
      .post<SessionTokens>(`${this.apiUrl}/auth/refresh`, { refreshToken }, { context: PUBLIC() })
      .pipe(
        tap((tokens) => this.session.set(tokens)),
        map((tokens) => tokens.accessToken),
        catchError((error: unknown) =>
          throwError(() => (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 400) ? new SessionExpiredError() : error)),
        ),
        finalize(() => (this.renewal = null)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.renewal;
  }

  /** Cierra la sesión de este dispositivo. Aunque la API no responda, la sesión local se borra. */
  logout(): Observable<unknown> {
    const refreshToken = this.session.refreshToken();
    this.session.clear();
    if (!refreshToken) return new Observable((subscriber) => subscriber.complete());
    return this.http.post(`${this.apiUrl}/auth/logout`, { refreshToken }, { context: PUBLIC() });
  }

  /** Cierra las sesiones en todos los dispositivos (requiere sesión activa). */
  logoutAll(): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/auth/logout-all`, {}).pipe(tap(() => this.session.clear()));
  }
}
