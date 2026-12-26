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

/** Llamadas del equipo (docs/api/API.md). Necesitan el negocio activo: el interceptor lo manda. */
@Injectable({ providedIn: 'root' })
export class TeamApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/businesses/current/members`;

  list(): Observable<Member[]> {
    return this.http.get<Member[]>(this.url);
  }

  add(email: string, role: Role): Observable<Member> {
    return this.http.post<Member>(this.url, { email, role });
  }

  changeRole(id: string, role: Role): Observable<Member> {
    return this.http.patch<Member>(`${this.url}/${id}`, { role });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
