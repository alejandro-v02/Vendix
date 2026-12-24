import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NAV_ITEMS } from '../navigation/nav-items';
import { ToastService } from '../notifications/toast.service';
import { Permission, ROLES, ROLE_LABELS, Role, can } from './access';

const STORAGE_KEY = 'vendix.role';

/**
 * El rol con el que se ve el panel. Mientras la sesión sea simulada se puede cambiar desde el menú
 * de la cuenta para ver qué ve cada persona del equipo; con la API real vendrá del negocio activo.
 */
@Injectable({ providedIn: 'root' })
export class Access {
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly role = signal<Role>(this.restore());
  readonly label = computed(() => ROLE_LABELS[this.role()]);
  /** Destinos del menú que este rol puede abrir. */
  readonly items = computed(() => NAV_ITEMS.filter((item) => !item.permission || can(this.role(), item.permission)));

  can(permission: Permission): boolean {
    return can(this.role(), permission);
  }

  /** Si este rol puede abrir esa ruta (los destinos sin permiso declarado son para todos). */
  canOpen(path: string): boolean {
    const item = NAV_ITEMS.find((i) => i.path === path);
    return !item?.permission || can(this.role(), item.permission);
  }

  setRole(role: Role): void {
    this.role.set(role);
    try { localStorage.setItem(STORAGE_KEY, role); } catch { /* sin almacenamiento: vale para esta sesión */ }
    // Quien se queda en una pantalla que su rol ya no puede abrir vuelve al inicio.
    if (!this.canOpen(this.router.url.split(/[?#]/)[0])) void this.router.navigateByUrl('/inicio');
  }

  private restore(): Role {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return ROLES.find((r) => r === stored) ?? 'OWNER';
    } catch {
      return 'OWNER';
    }
  }

  /** Aviso cuando alguien llega a un módulo que su rol no puede abrir. */
  deny(): void {
    this.toast.info(`Tu rol (${this.label()}) no tiene acceso a ese módulo`);
  }
}
