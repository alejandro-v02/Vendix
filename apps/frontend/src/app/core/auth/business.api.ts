import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Permission, Role } from '../access/access';
import { API_URL } from '../config/api-url';

/** Un negocio de la persona con su rol en él (`GET /api/businesses`). */
export interface BusinessSummary {
  id: string;
  name: string;
  slug: string;
  currency: string;
  timezone: string;
  role: Role;
}

/** El negocio activo y lo que el rol puede hacer (`GET /api/businesses/current`). */
export interface CurrentBusiness extends BusinessSummary {
  permissions: Permission[];
}

/** Llamadas de negocios (docs/api/API.md). */
@Injectable({ providedIn: 'root' })
export class BusinessApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  list(): Observable<BusinessSummary[]> {
    return this.http.get<BusinessSummary[]>(`${this.apiUrl}/businesses`);
  }

  create(name: string): Observable<BusinessSummary> {
    return this.http.post<BusinessSummary>(`${this.apiUrl}/businesses`, { name });
  }

  /** Necesita el negocio elegido: el interceptor lo manda en `X-Business-Id`. */
  current(): Observable<CurrentBusiness> {
    return this.http.get<CurrentBusiness>(`${this.apiUrl}/businesses/current`);
  }
}
