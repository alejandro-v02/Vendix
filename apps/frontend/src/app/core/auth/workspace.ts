import { Injectable, inject, signal } from '@angular/core';
import { Access } from '../access/access.service';
import { BusinessApi, BusinessSummary, CurrentBusiness } from './business.api';
import { SessionStore } from './session.store';
import { firstValueFrom } from 'rxjs';

/** Qué falta para poder entrar al panel después de iniciar sesión. */
export type WorkspaceStep = 'ready' | 'create' | 'choose';

/**
 * El negocio con el que trabaja la persona: lista los suyos, elige uno y trae su rol y permisos
 * (`GET /businesses/current`) para que el menú muestre solo lo que ese rol puede hacer.
 */
@Injectable({ providedIn: 'root' })
export class Workspace {
  private readonly api = inject(BusinessApi);
  private readonly session = inject(SessionStore);
  private readonly access = inject(Access);

  readonly businesses = signal<BusinessSummary[]>([]);
  readonly current = signal<CurrentBusiness | null>(null);

  /** Carga los negocios y elige uno si no hay duda: el último usado o el único que existe. */
  async load(): Promise<WorkspaceStep> {
    const list = await firstValueFrom(this.api.list());
    this.businesses.set(list);
    if (list.length === 0) return 'create';
    const saved = list.find((b) => b.id === this.session.businessId());
    const pick = saved ?? (list.length === 1 ? list[0] : null);
    if (!pick) return 'choose';
    await this.select(pick.id);
    return 'ready';
  }

  async select(id: string): Promise<void> {
    this.session.selectBusiness(id);
    try {
      const current = await firstValueFrom(this.api.current());
      this.current.set(current);
      this.access.useBusinessRole(current.role);
    } catch (error) {
      this.session.selectBusiness(null); // el negocio ya no existe o dejó de ser suyo
      this.current.set(null);
      throw error;
    }
  }

  async create(name: string): Promise<void> {
    const created = await firstValueFrom(this.api.create(name));
    this.businesses.update((list) => [...list, created]);
    await this.select(created.id);
  }

  /** Al cerrar sesión no queda nada del negocio anterior. */
  reset(): void {
    this.businesses.set([]);
    this.current.set(null);
    this.access.reset();
  }
}
