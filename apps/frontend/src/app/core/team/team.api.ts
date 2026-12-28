import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Role } from '../access/access';
import { API_URL } from '../config/api-url';

/** Una persona del equipo del negocio activo (`GET /api/businesses/current/members`). */
export interface Member {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  joinedAt: string;
  isYou: boolean;
}

/** Invitación pendiente: alguien sin cuenta al que se le envió un correo. */
export interface Invitation {
  id: string;
  email: string;
  role: Role;
  expiresAt: string;
  createdAt: string;
  invitation: true;
}

/** Si lo que devolvió `add` fue una invitación (el correo no tenía cuenta) y no un miembro. */
export function isInvitation(result: Member | Invitation): result is Invitation {
  return 'invitation' in result;
}

/** Llamadas del equipo (docs/api/API.md). Necesitan el negocio activo: el interceptor lo manda. */
@Injectable({ providedIn: 'root' })
export class TeamApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/businesses/current/members`;

  list(): Observable<Member[]> {
    return this.http.get<Member[]>(this.url);
  }

  /** Un correo con cuenta entra como miembro; uno sin cuenta recibe una invitación por correo. */
  add(email: string, role: Role): Observable<Member | Invitation> {
    return this.http.post<Member | Invitation>(this.url, { email, role });
  }

  invitations(): Observable<Invitation[]> {
    return this.http.get<Invitation[]>(`${this.url}/invitations`);
  }

  cancelInvitation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/invitations/${id}`);
  }

  changeRole(id: string, role: Role): Observable<Member> {
    return this.http.patch<Member>(`${this.url}/${id}`, { role });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
