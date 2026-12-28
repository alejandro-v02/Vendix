import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Role } from '../access/access';
import { API_URL } from '../config/api-url';
import { PUBLIC_REQUEST } from './auth.api';

/** De qué trata una invitación, antes de tener sesión. */
export interface InvitationPreview {
  email: string;
  role: Role;
  businessName: string;
  inviterName: string;
}

const KEY = 'vendix.invitation';

/** Llamadas de quien recibe una invitación, y el token que espera mientras inicia sesión o se registra. */
@Injectable({ providedIn: 'root' })
export class InvitationApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  preview(token: string): Observable<InvitationPreview> {
    return this.http.get<InvitationPreview>(`${this.apiUrl}/invitations/preview`, {
      params: { token },
      context: new HttpContext().set(PUBLIC_REQUEST, true),
    });
  }

  /** Requiere sesión con la cuenta del correo invitado. */
  accept(token: string): Observable<{ businessId: string }> {
    return this.http.post<{ businessId: string }>(`${this.apiUrl}/invitations/accept`, { token });
  }

  /** Guarda la invitación (solo en esta pestaña) para aceptarla al terminar de iniciar sesión. */
  remember(token: string): void {
    try { sessionStorage.setItem(KEY, token); } catch { /* sin almacenamiento: se vuelve a abrir el enlace */ }
  }

  pending(): string | null {
    try { return sessionStorage.getItem(KEY); } catch { return null; }
  }

  forget(): void {
    try { sessionStorage.removeItem(KEY); } catch { /* nada que borrar */ }
  }
}
