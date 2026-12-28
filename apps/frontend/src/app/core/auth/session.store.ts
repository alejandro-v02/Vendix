import { Injectable, computed, signal } from '@angular/core';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  /** Si ya confirmó su correo; las sesiones guardadas antes de este campo no lo traen. */
  emailVerified?: boolean;
}

/** Lo que devuelve la API al iniciar sesión o renovar. */
export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}

const STORAGE_KEY = 'vendix.session';
const BUSINESS_KEY = 'vendix.business';
const DEMO_KEY = 'vendix.demo';

interface Stored {
  refreshToken: string;
  user: SessionUser;
}

/**
 * Estado de la sesión. El token de acceso vive solo en memoria: dura 15 minutos y recargar la
 * página lo recupera con el de renovación. Este último sí se guarda en el navegador para que la
 * persona no tenga que iniciar sesión cada vez.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly tokens = signal<{ access: string | null; refresh: string | null }>({ access: null, refresh: null });

  readonly user = signal<SessionUser | null>(null);
  /** Negocio con el que se trabaja; viaja en `X-Business-Id`. */
  readonly businessId = signal<string | null>(null);
  readonly accessToken = computed(() => this.tokens().access);
  readonly refreshToken = computed(() => this.tokens().refresh);
  readonly signedIn = computed(() => this.tokens().refresh !== null);
  /** Modo demostración: se recorre el panel con datos de ejemplo, sin cuenta ni API. */
  readonly demo = signal(false);
  /** Se puede entrar al panel con una cuenta o en modo demostración. */
  readonly canEnter = computed(() => this.signedIn() || this.demo());

  constructor() {
    this.restore();
  }

  set({ accessToken, refreshToken, user }: SessionTokens): void {
    this.tokens.set({ access: accessToken, refresh: refreshToken });
    this.user.set(user);
    this.write(STORAGE_KEY, JSON.stringify({ refreshToken, user } satisfies Stored));
  }

  enterDemo(): void {
    this.demo.set(true);
    this.write(DEMO_KEY, '1');
  }

  /** El correo se acaba de confirmar: se actualiza sin pedir otra sesión. */
  markEmailVerified(): void {
    const user = this.user();
    const refresh = this.tokens().refresh;
    if (!user || !refresh) return;
    this.user.set({ ...user, emailVerified: true });
    this.write(STORAGE_KEY, JSON.stringify({ refreshToken: refresh, user: { ...user, emailVerified: true } } satisfies Stored));
  }

  selectBusiness(id: string | null): void {
    this.businessId.set(id);
    if (id) this.write(BUSINESS_KEY, id);
    else this.remove(BUSINESS_KEY);
  }

  clear(): void {
    this.tokens.set({ access: null, refresh: null });
    this.user.set(null);
    this.businessId.set(null);
    this.demo.set(false);
    this.remove(DEMO_KEY);
    this.remove(STORAGE_KEY);
    this.remove(BUSINESS_KEY);
  }

  private restore(): void {
    try {
      this.demo.set(localStorage.getItem(DEMO_KEY) === '1');
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as Partial<Stored>;
        if (typeof stored.refreshToken === 'string' && stored.user) {
          this.tokens.set({ access: null, refresh: stored.refreshToken });
          this.user.set(stored.user);
          this.businessId.set(localStorage.getItem(BUSINESS_KEY));
        }
      }
    } catch {
      this.remove(STORAGE_KEY); // dato dañado: se descarta y se pide iniciar sesión
    }
  }

  private write(key: string, value: string): void {
    try { localStorage.setItem(key, value); } catch { /* sin almacenamiento: vale mientras la pestaña siga abierta */ }
  }

  private remove(key: string): void {
    try { localStorage.removeItem(key); } catch { /* nada que borrar */ }
  }
}
